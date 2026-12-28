"""
AIoT Smart Road Monitor - AI Detection Service
FastAPI service for pothole detection inference with ThingSpeak GPS sync.
Requires weights with an explicit supported pothole class (refuses COCO fallback).
"""

import io
import logging
import os
import time
from datetime import datetime, timezone
from typing import Optional, Tuple

import httpx  # type: ignore
import uvicorn
from fastapi import FastAPI, File, HTTPException, UploadFile  # type: ignore
from fastapi.middleware.cors import CORSMiddleware  # type: ignore
from PIL import Image  # type: ignore
from pydantic import BaseModel  # type: ignore
from ultralytics import YOLO  # type: ignore

from model_utils import select_best_pothole_detection, validate_pothole_model

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(message)s",
    datefmt="%H:%M:%S",
)
log = logging.getLogger("ai-service")

BACKEND_URL = os.getenv("BACKEND_URL", "http://localhost:5001")
API_KEY = os.getenv("API_KEY", "")
MODEL_PATH = os.getenv("MODEL_PATH", "best.pt")
CONF_THRESHOLD = float(os.getenv("CONF_THRESHOLD", "0.25"))
THINGSPEAK_READ_KEY = os.getenv("THINGSPEAK_READ_KEY", "")
THINGSPEAK_CHANNEL_ID = os.getenv("THINGSPEAK_CHANNEL_ID", "")

model = None
model_compatible = False
model_status = "unavailable_missing_weights"
model_status_detail = f"Model file not found at {MODEL_PATH}"
supported_class_ids: list[int] = []

try:
    if os.path.exists(MODEL_PATH):
        candidate_model = YOLO(MODEL_PATH)
        ok, cls_ids, reason = validate_pothole_model(candidate_model)
        if ok:
            model = candidate_model
            model_compatible = True
            supported_class_ids = cls_ids
            model_status = "ready"
            model_status_detail = f"Loaded {MODEL_PATH} with pothole class ids {cls_ids}"
            log.info("✅ %s", model_status_detail)
        else:
            model_status = "unavailable_incompatible_weights"
            model_status_detail = reason
            log.error("❌ %s", model_status_detail)
    else:
        log.warning("⚠️ %s — model unavailable (no COCO yolov8n.pt fallback).", model_status_detail)
except Exception as e:
    model_status = "unavailable_load_error"
    model_status_detail = f"Model load error: {e}"
    log.error("❌ %s", model_status_detail)

app = FastAPI(
    title="InfraSense AI - Pothole Detection Service",
    description="Pothole class-verified inference service with optional ThingSpeak GPS sync",
    version="2.1.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)


class DetectionResult(BaseModel):
    detected: bool
    confidence: float
    severity: str
    class_name: Optional[str] = None
    lat: Optional[float] = None
    lng: Optional[float] = None
    description: str
    sent_to_backend: bool = False
    gps_source: str = "none"


async def fetch_latest_gps() -> Tuple[Optional[float], Optional[float]]:
    """Fetch recent coordinates from ThingSpeak fields 4/5 when configured."""
    if not THINGSPEAK_CHANNEL_ID:
        return None, None
    url = f"https://api.thingspeak.com/channels/{THINGSPEAK_CHANNEL_ID}/feeds/last.json"
    params = {"api_key": THINGSPEAK_READ_KEY} if THINGSPEAK_READ_KEY else {}

    try:
        async with httpx.AsyncClient() as client:
            resp = await client.get(url, params=params, timeout=5.0)
            if resp.status_code == 200:
                data = resp.json()
                lat = float(data.get("field4")) if data.get("field4") else None
                lng = float(data.get("field5")) if data.get("field5") else None
                return lat, lng
    except Exception as e:
        log.warning("⚠️ ThingSpeak GPS fetch failed: %s", e)

    return None, None


@app.get("/health")
async def health_check():
    return {
        "status": "ready" if model_compatible else "model_unavailable",
        "model_loaded": model_compatible,
        "model_status": model_status,
        "detail": model_status_detail,
        "supported_class_ids": supported_class_ids,
        "backend": BACKEND_URL,
        "timestamp": datetime.now(timezone.utc).isoformat(),
    }


@app.post("/detect", response_model=DetectionResult)
async def detect_pothole(
    image: UploadFile = File(...),
    lat: Optional[float] = None,
    lng: Optional[float] = None,
    road_name: Optional[str] = None,
):
    """Run class-verified pothole inference and select the highest-confidence pothole box."""
    if not model or not model_compatible:
        raise HTTPException(
            status_code=503,
            detail=f"Model unavailable: {model_status_detail}",
        )

    if not image.content_type or not image.content_type.startswith("image/"):
        raise HTTPException(status_code=400, detail="File must be an image")

    try:
        image_data = await image.read()
        pil_img = Image.open(io.BytesIO(image_data))
        if pil_img.mode != "RGB":
            pil_img = pil_img.convert("RGB")
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Image processing error: {e}")

    t_start = time.perf_counter()
    results = model(pil_img, conf=CONF_THRESHOLD, verbose=False)
    t_end = time.perf_counter()

    all_boxes = []
    for r in results:
        if hasattr(r, "boxes") and r.boxes is not None:
            all_boxes.extend(list(r.boxes))

    picked = select_best_pothole_detection(
        all_boxes, getattr(model, "names", {}), conf_threshold=CONF_THRESHOLD
    )
    detected = bool(picked["detected"])
    confidence = float(picked["confidence"])

    gps_source = "request"
    if lat is None or lng is None:
        sync_lat, sync_lng = await fetch_latest_gps()
        if sync_lat is not None and sync_lng is not None:
            lat, lng = sync_lat, sync_lng
            gps_source = "thingspeak_sync"
        else:
            gps_source = "none"

    if not detected:
        severity = "low"
    elif confidence > 0.85:
        severity = "critical"
    elif confidence > 0.70:
        severity = "high"
    elif confidence > 0.50:
        severity = "medium"
    else:
        severity = "low"

    result = DetectionResult(
        detected=detected,
        confidence=round(confidence, 3),
        severity=severity,
        class_name=picked["class_name"],
        lat=lat,
        lng=lng,
        description=(
            f"Inference {(t_end - t_start) * 1000:.0f} ms. "
            f"Best pothole conf={confidence:.1%}; ignored_non_target={picked['ignored_non_target_count']}."
        ),
        gps_source=gps_source,
    )

    if detected and lat is not None and lng is not None and BACKEND_URL and API_KEY:
        try:
            async with httpx.AsyncClient() as client:
                xyxy = picked["bbox_xyxy"] or [0.0, 0.0, 0.0, 0.0]
                payload = {
                    "lat": lat,
                    "lng": lng,
                    "severity": severity,
                    "source": "ai_camera",
                    "confidence": confidence,
                    "bboxWidth": int(abs(xyxy[2] - xyxy[0])),
                    "bboxHeight": int(abs(xyxy[3] - xyxy[1])),
                    "roadName": road_name or "Camera Survey Feed",
                    "description": f"Class-verified pothole ({confidence:.1%}). GPS Sync: {gps_source}",
                }
                resp = await client.post(
                    f"{BACKEND_URL}/api/pothole",
                    json=payload,
                    headers={"x-api-key": API_KEY},
                    timeout=10.0,
                )
                result.sent_to_backend = resp.status_code in (200, 201)
        except Exception as e:
            log.error("❌ Backend sync failed: %s", e)

    return result


if __name__ == "__main__":
    uvicorn.run(app, host="0.0.0.0", port=int(os.getenv("PORT", "8000")))

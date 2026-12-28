"""Strict pothole class verification and best-box selection for AI inference."""

from __future__ import annotations

from typing import Any, Mapping, Sequence, Tuple

SUPPORTED_POTHOLE_CLASSES = frozenset({"pothole", "potholes", "d40", "d40_pothole"})


def normalize_class_names(names: Any) -> dict[int, str]:
    """Normalize Ultralytics `model.names` (dict or list) into `{idx: lower_name}`."""
    if names is None:
        return {}
    if isinstance(names, Mapping):
        return {int(k): str(v).strip().lower() for k, v in names.items()}
    if isinstance(names, Sequence) and not isinstance(names, (str, bytes)):
        return {idx: str(v).strip().lower() for idx, v in enumerate(names)}
    return {}


def get_supported_pothole_class_ids(names: Any) -> list[int]:
    """Return all class indices matching supported pothole labels."""
    norm = normalize_class_names(names)
    return sorted(idx for idx, label in norm.items() if label in SUPPORTED_POTHOLE_CLASSES)


def validate_pothole_model(model: Any) -> Tuple[bool, list[int], str]:
    """
    Verify that a loaded detector exposes at least one supported pothole class.
    Rejects generic COCO weights or unlabelled models cleanly.
    """
    if model is None:
        return False, [], "Model not loaded."
    names = getattr(model, "names", None)
    pothole_ids = get_supported_pothole_class_ids(names)
    if not pothole_ids:
        sample = list(normalize_class_names(names).values())[:8]
        return (
            False,
            [],
            f"Incompatible detector weights: no supported pothole class in {sample}",
        )
    return True, pothole_ids, "ok"


def select_best_pothole_detection(
    boxes: Sequence[Any],
    names: Any,
    conf_threshold: float = 0.25,
) -> dict[str, Any]:
    """
    Inspect every predicted box and select the highest-confidence box whose class
    is in SUPPORTED_POTHOLE_CLASSES (never blindly picks `boxes[0]`).
    """
    pothole_ids = set(get_supported_pothole_class_ids(names))
    norm_names = normalize_class_names(names)
    if not pothole_ids or not boxes:
        return {
            "detected": False,
            "confidence": 0.0,
            "class_name": None,
            "eligible_count": 0,
            "ignored_non_target_count": len(boxes) if boxes else 0,
            "bbox_xyxy": None,
        }

    best_conf = 0.0
    best_cls_name: str | None = None
    best_xyxy: list[float] | None = None
    eligible_count = 0
    ignored_count = 0

    for box in boxes:
        conf_val = float(box.conf[0]) if hasattr(box.conf, "__getitem__") else float(box.conf)
        cls_val = int(box.cls[0]) if hasattr(box.cls, "__getitem__") else int(box.cls)
        if cls_val not in pothole_ids:
            ignored_count += 1
            continue
        if conf_val < conf_threshold:
            continue
        eligible_count += 1
        if conf_val > best_conf:
            best_conf = conf_val
            best_cls_name = norm_names.get(cls_val, "pothole")
            raw_xyxy = box.xyxy[0].tolist() if hasattr(box.xyxy[0], "tolist") else list(box.xyxy[0])
            best_xyxy = [float(v) for v in raw_xyxy[:4]]

    return {
        "detected": best_xyxy is not None,
        "confidence": float(best_conf),
        "class_name": best_cls_name,
        "eligible_count": eligible_count,
        "ignored_non_target_count": ignored_count,
        "bbox_xyxy": best_xyxy,
    }

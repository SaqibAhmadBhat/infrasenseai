"""Three-case encounter fusion scoring and tie-broken segment ranking reference."""

from __future__ import annotations

from typing import Any


def score_encounter_details(row: dict[str, Any], method: str, proto: dict[str, Any]) -> dict[str, Any]:
    """
    Evaluate one aligned encounter under A_repeated_camera, C_fusion_no_wheel_path,
    or D_fusion_wheel_path. Methods C and D preserve identical behavior on missing
    motion telemetry or uncertain geometry.
    """
    cam_conf = float(row["camera_confidence"])
    thresh = float(proto["fusion"]["decision_threshold"])
    wp_case = str(row["wheel_path_case"])
    sharp_pred = bool(row["vib_sharp_impact"])
    hump_pred = bool(row["vib_hump_like"])
    stream_ok = bool(row["vib_stream_healthy"])
    timing_usable = bool(row.get("timing_window_usable", True))
    unc_reason = str(row.get("uncertainty_reason", ""))

    if method == "A_repeated_camera":
        retained = cam_conf >= thresh
        return {
            "candidate_retained": retained,
            "issued_alert": retained,
            "fallback_used": False,
            "decision_score": round(cam_conf, 4),
            "decision_note": "camera_only",
        }

    if method in ("C_fusion_no_wheel_path", "D_fusion_wheel_path"):
        if not stream_ok or not timing_usable or wp_case == "UNCERTAIN_PATH_OR_TELEMETRY":
            retained = cam_conf >= thresh
            return {
                "candidate_retained": retained,
                "issued_alert": False,
                "fallback_used": True,
                "decision_score": round(cam_conf, 4),
                "decision_note": f"fallback_preserved({unc_reason or 'uncertain_geometry_or_telemetry'})",
            }

        if hump_pred:
            pen = float(proto["fusion"]["d_crossing_absent_vib_penalty"])
            score = max(0.0, cam_conf - pen)
            return {
                "candidate_retained": score >= thresh,
                "issued_alert": False,
                "fallback_used": False,
                "decision_score": round(score, 4),
                "decision_note": "hump_waveform_penalty",
            }

        if method == "C_fusion_no_wheel_path":
            if sharp_pred:
                score = min(1.0, cam_conf + float(proto["fusion"]["d_crossing_vib_support_bonus"]))
                retained = score >= thresh
                return {
                    "candidate_retained": retained,
                    "issued_alert": retained,
                    "fallback_used": False,
                    "decision_score": round(score, 4),
                    "decision_note": "c_vib_supported",
                }
            score = max(0.0, cam_conf - float(proto["fusion"]["c_uniform_absent_vib_penalty"]))
            retained = score >= thresh
            return {
                "candidate_retained": retained,
                "issued_alert": retained,
                "fallback_used": False,
                "decision_score": round(score, 4),
                "decision_note": "c_uniform_no_vib_penalty",
            }

        if wp_case == "LIKELY_CROSSING":
            if sharp_pred:
                score = min(1.0, cam_conf + float(proto["fusion"]["d_crossing_vib_support_bonus"]))
                retained = score >= thresh
                return {
                    "candidate_retained": retained,
                    "issued_alert": retained,
                    "fallback_used": False,
                    "decision_score": round(score, 4),
                    "decision_note": "d_case1_crossing_vib_supported",
                }
            score = max(0.0, cam_conf - float(proto["fusion"]["d_crossing_absent_vib_penalty"]))
            return {
                "candidate_retained": score >= thresh,
                "issued_alert": False,
                "fallback_used": False,
                "decision_score": round(score, 4),
                "decision_note": "d_case1_crossing_absent_vib_penalty",
            }

        score = max(0.0, cam_conf - float(proto["fusion"]["d_bypass_absent_vib_penalty"]))
        return {
            "candidate_retained": score >= thresh,
            "issued_alert": False,
            "fallback_used": False,
            "decision_score": round(score, 4),
            "decision_note": "d_case2_bypass_candidate_awaiting_repeat",
        }

    raise ValueError(f"Unknown method: {method}")

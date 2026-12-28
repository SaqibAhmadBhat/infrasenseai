"""Inspectable ground-plane wheel-path geometry & lead-time estimator."""

from __future__ import annotations

import math
from dataclasses import dataclass
from typing import Any


@dataclass(frozen=True)
class WheelPathEstimate:
    geometry_reliable: bool
    uncertainty_reason: str
    x_ahead_m: float | None
    y_lateral_m: float | None
    defect_width_m: float | None
    wheel_overlap: float
    expected_path_case: str  # LIKELY_CROSSING | LIKELY_BYPASS | UNCERTAIN_PATH
    lead_times_s: list[float]


def estimate_wheel_path(
    bbox_x1: float,
    bbox_y1: float,
    bbox_x2: float,
    bbox_y2: float,
    speed_mps: float | None,
    gps_reliable: bool,
    cam_cfg: dict[str, Any],
    veh_cfg: dict[str, Any],
    pitch_reliable: bool = True,
) -> WheelPathEstimate:
    """
    Estimate road-plane forward distance, lateral offset, wheel-path overlap,
    and axle arrival lead times from camera intrinsics, mount, and vehicle geometry.
    """
    if not gps_reliable:
        return WheelPathEstimate(False, "unreliable_or_stale_gps", None, None, None, 0.0, "UNCERTAIN_PATH", [])
    if not pitch_reliable:
        return WheelPathEstimate(False, "unreliable_camera_pitch_or_occlusion", None, None, None, 0.0, "UNCERTAIN_PATH", [])
    if speed_mps is None or math.isnan(speed_mps) or speed_mps < cam_cfg["min_speed_mps"]:
        return WheelPathEstimate(False, "speed_too_low_or_missing", None, None, None, 0.0, "UNCERTAIN_PATH", [])

    fx = float(cam_cfg["fx_px"])
    fy = float(cam_cfg["fy_px"])
    cx = float(cam_cfg["cx_px"])
    cy = float(cam_cfg["cy_px"])
    h = float(cam_cfg["mount_height_m"])
    pitch = math.radians(float(cam_cfg["pitch_down_deg"]))
    lat_off = float(cam_cfg["lateral_offset_m"])

    u_center = 0.5 * (bbox_x1 + bbox_x2)
    v_bottom = max(bbox_y1, bbox_y2)
    alpha = math.atan2(v_bottom - cy, fy)
    ray_down = pitch + alpha
    horizon_angle_margin = math.radians(1.5)
    if ray_down <= horizon_angle_margin or v_bottom <= (cy - fx * math.tan(pitch) + float(cam_cfg["horizon_margin_px"])):
        return WheelPathEstimate(False, "bbox_near_horizon_or_above", None, None, None, 0.0, "UNCERTAIN_PATH", [])

    x_ahead = h / math.tan(ray_down)
    if x_ahead < cam_cfg["min_ahead_m"] or x_ahead > cam_cfg["max_ahead_m"]:
        return WheelPathEstimate(False, "projected_distance_out_of_range", round(x_ahead, 3), None, None, 0.0, "UNCERTAIN_PATH", [])

    slant_z = math.sqrt(x_ahead ** 2 + h ** 2)
    y_center = ((u_center - cx) / fx) * slant_z + lat_off
    y_left = ((min(bbox_x1, bbox_x2) - cx) / fx) * slant_z + lat_off
    y_right = ((max(bbox_x1, bbox_x2) - cx) / fx) * slant_z + lat_off
    defect_width = max(0.15, abs(y_right - y_left))

    half_track = float(veh_cfg["track_width_m"]) / 2.0
    half_swath = float(veh_cfg["tire_width_m"]) / 2.0 + float(veh_cfg["wheel_swath_margin_m"])
    d_left = y_center - defect_width / 2.0
    d_right = y_center + defect_width / 2.0

    def interval_overlap_frac(a0: float, a1: float, b0: float, b1: float) -> float:
        inter = max(0.0, min(a1, b1) - max(a0, b0))
        denom = max(1e-6, min(a1 - a0, b1 - b0))
        return inter / denom

    ov_l = interval_overlap_frac(d_left, d_right, -half_track - half_swath, -half_track + half_swath)
    ov_r = interval_overlap_frac(d_left, d_right, half_track - half_swath, half_track + half_swath)
    overlap = max(ov_l, ov_r)

    case = "LIKELY_CROSSING" if overlap >= float(veh_cfg["wheel_overlap_threshold"]) else "LIKELY_BYPASS"
    cam_to_front = float(veh_cfg["cam_to_front_axle_m"])
    lead_times = [round((x_ahead + cam_to_front + float(ax)) / speed_mps, 4) for ax in veh_cfg["axle_spacings_from_front_m"]]

    return WheelPathEstimate(
        geometry_reliable=True,
        uncertainty_reason="",
        x_ahead_m=round(x_ahead, 3),
        y_lateral_m=round(y_center, 3),
        defect_width_m=round(defect_width, 3),
        wheel_overlap=round(overlap, 4),
        expected_path_case=case,
        lead_times_s=lead_times,
    )

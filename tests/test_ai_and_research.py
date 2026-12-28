import json
import sys
import unittest
from pathlib import Path
from types import SimpleNamespace

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "ai-service"))
sys.path.insert(0, str(ROOT))

from model_utils import (  # noqa: E402
    select_best_pothole_detection,
    validate_pothole_model,
)
from research.fuse_and_rank import score_encounter_details  # noqa: E402
from research.geometry import estimate_wheel_path  # noqa: E402


class FakeBox:
    def __init__(self, cls_id: int, conf: float, xyxy: list[float]):
        self.cls = [cls_id]
        self.conf = [conf]
        self.xyxy = [xyxy]


class DetectorVerificationTests(unittest.TestCase):
    def test_rejects_generic_coco_weights(self):
        coco_model = SimpleNamespace(names={0: "person", 1: "bicycle", 2: "car", 5: "bus"})
        ok, cls_ids, reason = validate_pothole_model(coco_model)
        self.assertFalse(ok)
        self.assertEqual(cls_ids, [])
        self.assertIn("Incompatible", reason)

    def test_missing_model_unavailable(self):
        ok, cls_ids, _ = validate_pothole_model(None)
        self.assertFalse(ok)
        self.assertEqual(cls_ids, [])

    def test_accepts_d40_and_pothole_classes_and_picks_best_eligible_box(self):
        names = {0: "Longitudinal Crack", 2: "Alligator Crack", 3: "D40_pothole", 5: "car"}
        # Unrelated high-conf car is first, lower-conf D40 is second, higher-conf D40 is third
        boxes = [
            FakeBox(5, 0.96, [10, 10, 200, 200]),
            FakeBox(3, 0.51, [50, 50, 90, 90]),
            FakeBox(3, 0.78, [120, 120, 190, 175]),
            FakeBox(2, 0.89, [20, 20, 60, 60]),
        ]
        picked = select_best_pothole_detection(boxes, names, conf_threshold=0.25)
        self.assertTrue(picked["detected"])
        self.assertAlmostEqual(picked["confidence"], 0.78)
        self.assertEqual(picked["class_name"], "d40_pothole")
        self.assertEqual(picked["eligible_count"], 2)
        self.assertEqual(picked["ignored_non_target_count"], 2)
        self.assertEqual(picked["bbox_xyxy"], [120.0, 120.0, 190.0, 175.0])

    def test_unrelated_objects_or_empty_results_return_not_detected(self):
        names = {0: "pothole", 1: "car", 2: "dog"}
        res_empty = select_best_pothole_detection([], names, conf_threshold=0.25)
        self.assertFalse(res_empty["detected"])

        res_unrelated = select_best_pothole_detection(
            [FakeBox(1, 0.95, [0, 0, 100, 100]), FakeBox(2, 0.88, [50, 50, 90, 90])],
            names,
            conf_threshold=0.25,
        )
        self.assertFalse(res_unrelated["detected"])
        self.assertEqual(res_unrelated["eligible_count"], 0)
        self.assertEqual(res_unrelated["ignored_non_target_count"], 2)


class WheelPathResearchParityTests(unittest.TestCase):
    def setUp(self):
        self.proto = json.loads((ROOT / "protocol" / "frozen_protocol_v1.json").read_text())
        self.evidence = json.loads((ROOT / "data" / "research-evidence.json").read_text())

    def test_bypass_software_example_matches_findings(self):
        ex = self.evidence["simulationComparison"]["softwareRuleExample"]
        row = {
            "camera_confidence": ex["cameraScore"],
            "wheel_path_case": "LIKELY_BYPASS",
            "vib_sharp_impact": False,
            "vib_hump_like": False,
            "vib_stream_healthy": True,
            "timing_window_usable": True,
        }
        c_res = score_encounter_details(row, "C_fusion_no_wheel_path", self.proto)
        d_res = score_encounter_details(row, "D_fusion_wheel_path", self.proto)
        self.assertAlmostEqual(c_res["decision_score"], ex["conventionalScoreOnBypass"])
        self.assertAlmostEqual(d_res["decision_score"], ex["wheelAwareScoreOnBypass"])
        self.assertFalse(c_res["candidate_retained"])
        self.assertTrue(d_res["candidate_retained"])
        self.assertFalse(c_res["issued_alert"])
        self.assertFalse(d_res["issued_alert"])

    def test_parity_under_missing_telemetry_and_uncertain_geometry(self):
        for case_label, stream_ok in [
            ("LIKELY_CROSSING", False),
            ("UNCERTAIN_PATH_OR_TELEMETRY", True),
        ]:
            row = {
                "camera_confidence": 0.70,
                "wheel_path_case": case_label,
                "vib_sharp_impact": False,
                "vib_hump_like": False,
                "vib_stream_healthy": stream_ok,
                "timing_window_usable": stream_ok,
                "uncertainty_reason": "test_fallback",
            }
            c_res = score_encounter_details(row, "C_fusion_no_wheel_path", self.proto)
            d_res = score_encounter_details(row, "D_fusion_wheel_path", self.proto)
            self.assertEqual(c_res["candidate_retained"], d_res["candidate_retained"])
            self.assertEqual(c_res["issued_alert"], d_res["issued_alert"])
            self.assertEqual(c_res["decision_score"], d_res["decision_score"])
            self.assertTrue(c_res["fallback_used"] and d_res["fallback_used"])
            self.assertFalse(d_res["issued_alert"])

    def test_wheel_path_projection_classifies_crossing_and_bypass(self):
        cam = self.proto["camera"]
        veh = self.proto["vehicle"]
        est_center = estimate_wheel_path(620, 440, 660, 480, 9.2, True, cam, veh)
        self.assertTrue(est_center.geometry_reliable)
        self.assertEqual(est_center.expected_path_case, "LIKELY_BYPASS")

        est_right = estimate_wheel_path(790, 440, 840, 480, 9.2, True, cam, veh)
        self.assertTrue(est_right.geometry_reliable)
        self.assertEqual(est_right.expected_path_case, "LIKELY_CROSSING")


if __name__ == "__main__":
    unittest.main()

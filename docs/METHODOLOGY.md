# InfraSense AI — Evaluation & Wheel-Path Fusion Methodology

This document summarizes the engineering design, evaluation protocol, and data boundaries for InfraSense AI. All numeric metrics live in `data/research-evidence.json` and are checked automatically against this repository.

---

## 1. System Problem & Three-Case Wheel-Path Rule

When a forward-facing road camera sees a pothole, a vehicle's tires only sweep two narrow longitudinal swaths (`~0.28 m` tire width + `0.14 m` margin on a calibrated `2.05 m` track, or a single illustrative swept swath for a two-wheeler). If a rider or bus straddles or bypasses the defect, an onboard accelerometer registers normal background road noise rather than an impact spike.

Conventional camera-vibration fusion penalizes visual detections whenever synchronized vibration is absent. Under a tight three-segment inspection budget per corridor (`3 × 100 m`), dropping bypassed sightings pushes true defect clusters outside the selected inspection shortlist.

InfraSense evaluates every visual detection (`score >= 0.50`) using ground-plane homography projection (`research/geometry.py`, ported deterministically to `lib/wheelPathFusion.ts`) and classifies three mutually exclusive cases:

1. **Case 1 — `LIKELY_CROSSING` (`wheel_overlap >= 0.35`)**:
   - Expected axle crossing time is scaled by GPS speed (`(x_ahead + cam_to_front + axle_spacing) / speed_mps`, tolerance `±0.35 s`).
   - Sharp impulse (`peak >= 0.45 g`, duration `<= 0.28 s`): adds provisional `+0.22` confirmation score (capped at `1.00`) and permits an immediate alert when thresholded.
   - Missing impact (or sustained `>= 0.35 s` speed-hump pulse): applies provisional `-0.30` penalty.
2. **Case 2 — `LIKELY_BYPASS` (`wheel_overlap < 0.35`)**:
   - Absent vibration is physically expected when wheels miss the defect.
   - Wheel-aware fusion applies `0.0` absent-vibration penalty (retaining visual score, e.g., `0.70` vs `0.40` in conventional fusion) with `issued_alert = false`. A single-pass bypass remains a **candidate awaiting repeat pass (`pass_count >= 2`)** rather than emitting an immediate uncorroborated alert.
3. **Case 3 — `UNCERTAIN_PATH_OR_TELEMETRY`**:
   - Triggered when IMU telemetry has sampling gaps (`> 0.25 s`), saturated/uncalibrated samples, speed `< 1.5 m/s`, stale GPS (`> 2.0 s`), unreliable pitch, or invalid coordinates.
   - Missing vibration is never coerced to `0.0 g`. Both Conventional Fusion and Wheel-Aware Fusion follow the exact same fallback (`decision_score = camera_score`, `issued_alert = false`, preserved for review).

---

## 2. Dataset & Provenance Separation

InfraSense strictly separates four evidence categories:

1. **`Public benchmark (static test splits)`**: Four external pothole ONNX models (`RF-DETR Nano v4`, `YOLOv8s vinothvikas`, `YOLOv8s peterhdd`, `YOLOv8n seanjudelyons`) evaluated under identical `IoU >= 0.50`, `conf >= 0.25`, and Apple M4 CPU single-image timing on `Chitholian` (`133` images, `299` boxes) and redistributed `RDD_2022India` (`1,166` images, `201` `D40` boxes; `1,017` images have no `D40` label). Neither checkpoint transfers zero-shot across both splits, and `vinothvikas` has RDD India training exposure.
2. **`Public benchmark (RoadSens-4M v3 motion stream)`**: Independent smartphone linear-acceleration corpus (`70` calibration, `26` held-out sessions, threshold `~6.68 m/s²`, `4,000` session bootstrap resamples). Measures button-press window trigger activity (`7.52%` vs `7.10%`, diff `+0.42 pp`, 95% CI `-5.72` to `+5.93 pp`), not pothole recall, and is never paired with the camera splits as a simultaneous drive.
3. **`Simulated corridor`**: Synthetic multi-pass test corridors (`CORR-SIM-01`, `CORR-SIM-02`, `10` reference sites each, `8 × 100 m` directional segments per corridor, `3` inspection slots selected per method). Tests software rule behavior and inspection-budget yield under controlled bypass, crossing, speed-hump, and dropout scenarios.
4. **`Pending paired field trial`**: Zero paired road corridors or live commercial operator trips have been completed yet. Width changes (`px/m` homography), multi-defect/asset tags beyond potholes, and route detour time/fuel impacts remain illustrative until local road capture is annotated by independent blinded reviewers.

---

## 3. Planned Paired Field Validation Protocol

1. Lock camera intrinsics, threshold, and wheel-swath margin on a dedicated calibration corridor.
2. Record at least three passes across each of two unseen test corridors (`100 m` directional segments), capturing smartphone/camera frames, IMU acceleration (`g_hp`), and NMEA/device GPS with explicit fix quality checks.
3. Obtain blinded independent annotations before viewing model outputs.
4. Score distinct reference defects in the top three selected segments per method, false alerts per kilometre, and verified survey coverage.

---

## 4. Research Preservation & Citation

To ensure long-term reproducibility independent of mutable web hosts or live branches, the software source snapshot, reproducible Python pipeline (`research/`, `protocol/`, `firmware/`, `fixtures/`, `templates/`, `tests/`), benchmark outputs, and technical brief are preserved under Zenodo archival identifier **`10.5281/zenodo.25728255`** ([https://doi.org/10.5281/zenodo.25728255](https://doi.org/10.5281/zenodo.25728255)):

- **Record Title:** *InfraSense AI – Smartphone-Based Intelligent Rural Road Survey*
- **Creator:** Saqib Ahmad Bhat ([ORCID: `0009-0003-9248-6174`](https://orcid.org/0009-0003-9248-6174)) — Founder & Lead Architect
- **License:** Creative Commons Attribution 4.0 International (`CC-BY-4.0`)
- **Citation Metadata:** See [`CITATION.cff`](../CITATION.cff) at the repository root.

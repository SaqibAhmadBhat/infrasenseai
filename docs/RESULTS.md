# InfraSense AI — Verified Research & Simulation Results

> **Generated from `data/research-evidence.json`** via `node scripts/validate-research.mjs`. Do not edit numbers manually.

**Evidence boundaries:** InfraSense AI separates external static-image camera benchmarks, external smartphone accelerometer trigger analysis, synthetic corridor simulation results, and pending paired road trials. None of the public or simulated numbers are claimed as measured field performance.

### Camera Checkpoints (`Public benchmark — static image splits`)

Evaluated on **1,299 public images** and **500 labelled pothole boxes** (Chitholian: `133` images / `299` boxes; RDD_2022India: `1,166` images / `201` D40 boxes with `1,017` images lacking a D40 label). Hits require confidence `>= 0.25` and IoU `>= 0.50`. Times are median **Apple M4 CPU** single-image ONNX inference latency only (not smartphone latency).

| Split | Detector | Hits / Labels | Precision | Recall | AP50 | AP50-95 | Median Inference | Note |
|---|---|---:|---:|---:|---:|---:|---:|:---:|
| Chitholian | RF-DETR Nano v4 | 198/299 | 71.48% | 66.22% | 69.31% | 38.46% | 119.26 ms | |
| Chitholian | YOLOv8s vinothvikas | 1/299 | 33.33% | 0.33% | 3.10% | 1.23% | 92.65 ms | |
| Chitholian | YOLOv8s peterhdd | 132/299 | 48.89% | 44.15% | 42.41% | 18.39% | 92.77 ms | * |
| Chitholian | YOLOv8n seanjudelyons | 79/299 | 45.93% | 26.42% | 26.15% | 14.04% | 45.54 ms | |
| RDD_2022India | RF-DETR Nano v4 | 0/201 | 0% | 0% | <0.1% | <0.1% | 120.00 ms | |
| RDD_2022India | YOLOv8s vinothvikas | 87/201 | 54.04% | 43.28% | 39.57% | 20.47% | 91.20 ms | * |
| RDD_2022India | YOLOv8s peterhdd | 0/201 | 0% | 0% | <0.1% | <0.1% | 94.76 ms | |
| RDD_2022India | YOLOv8n seanjudelyons | 0/201 | 0% | 0% | <0.1% | <0.1% | 45.67 ms | |

\* *`vinothvikas` trained on RDD data including India (potential test overlap); `peterhdd` trained on public Roboflow crops. These scores describe the listed splits only and do not establish a single product accuracy number.*

### Motion Trigger Check (`Public benchmark — RoadSens-4M v3, separate stream`)

Across `70` calibration and `26` held-out sessions with threshold `~6.68 m/s²`, triggers occurred in **23/306 (7.52%)** button-press windows vs **86/1,212 (7.10%)** unmarked windows (difference **+0.42 pp**, 95% interval **-5.72 to +5.93 pp** across `4,000` session bootstrap resamples — spanning zero). These rates measure sensor trigger activity, not pothole recall, and come from a separate dataset than the camera splits.

### Three-Inspection Budget Simulation (`Simulated corridor`)

> **Three inspections per corridor reached 8 of 10 reference sites in each simulation.**

Each method selected three `100 m` segments per simulated corridor (`10` reference sites each).

| Method | Corridor 1 | Corridor 2 | Combined Yield | True Immediate Alerts | False Immediate Alerts |
|---|---:|---:|---:|---:|---:|
| Repeated vision | 8/10 | 8/10 | 16/20 | 57/60 | 2 |
| Conventional fusion | 6/10 | 7/10 | 13/20 | 28/60 | 0 |
| Wheel-aware fusion | 8/10 | 8/10 | 16/20 | 28/60 | 0 |

- **Software bypass example (`[Simulated corridor software example]`):** camera score `0.70`, likely bypass vibration peak `0.12 g` below provisional `0.45 g` threshold -> conventional fusion penalizes `-0.30` to `0.40`, while wheel-aware fusion retains `0.70` for repeat-pass review without emitting an immediate alert (for likely crossings, sharp impact adds `+0.22`).
- **Interpretation limits:** wheel-aware fusion matched repeated vision on three-inspection yield (`16/20`) and avoided `2` false immediate alerts, but issued `29` fewer true immediate alerts (`28/60` vs `57/60`). Simulated detour routing added `280 m` and avoided `0` reference sites. Paired local road trials remain `0`.

---

## Methodology, Research Preservation & Data Limits

- See [METHODOLOGY.md](./METHODOLOGY.md) for camera, motion, wheel-path geometry, and planned paired field-trial protocols.
- See `data/research-evidence.json` for structured machine-readable values consumed by `/research` and `/demo`.
- **Research Preservation & Citation:** [`10.5281/zenodo.25728255`](https://doi.org/10.5281/zenodo.25728255) (`CC-BY-4.0`, ORCID [`0009-0003-9248-6174`](https://orcid.org/0009-0003-9248-6174)) · See [`CITATION.cff`](../CITATION.cff).

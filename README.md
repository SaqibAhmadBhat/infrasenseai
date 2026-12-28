<div align="center">

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="./docs/assets/banner-dark.svg">
  <source media="(prefers-color-scheme: light)" srcset="./docs/assets/banner-light.svg">
  <img alt="InfraSense AI — Smartphone Road Survey and Wheel-Path Sensor Fusion" src="./docs/assets/banner-dark.svg" width="100%">
</picture>

# InfraSense AI — Wheel-Aware Smartphone Road Survey

**Prioritizing which three road stretches an inspection team should survey first — without silently discarding potholes that drivers swerve around.**

[**Explore the Road Survey (`/demo`) →**](https://infrasenseai.online/demo) · [**Benchmarks & Limits (`/research`)**](https://infrasenseai.online/research) · [**Architecture (`/overview`)**](https://infrasenseai.online/overview)

[![CI](https://github.com/SaqibAhmadBhat/infrasenseai/actions/workflows/ci.yml/badge.svg)](https://github.com/SaqibAhmadBhat/infrasenseai/actions/workflows/ci.yml)
[![Zenodo DOI](https://zenodo.org/badge/DOI/10.5281/zenodo.25728255.svg)](https://doi.org/10.5281/zenodo.25728255)
![Next.js 16](https://img.shields.io/badge/Next.js-16-000000?logo=nextdotjs&logoColor=white)
![Python 3.12](https://img.shields.io/badge/Python-3.12-3776AB?logo=python&logoColor=white)
![Interface EN | தமிழ்](https://img.shields.io/badge/UI-EN%20%7C%20%E0%AE%A4%E0%AE%AE%E0%AE%BF%E0%AE%B4%E0%AF%8D-0d9488)
![Survey Exports GeoJSON KML KMZ PDF](https://img.shields.io/badge/Exports-GeoJSON%20%7C%20KML%20%7C%20KMZ%20%7C%20PDF-0284c7)

</div>

---

## Live Workbench Preview (`SIMULATED REPLAY · NO LOGIN`)

[`/demo`](https://infrasenseai.online/demo) runs **offline-safe in any browser** without login, camera permission, GPS prompt, or server database writes. Switch between **Corridor 1** and **Corridor 2**, inspect ranked `100 m` segments (`S01`–`S08`), toggle **EN / தமிழ்** or **Dark / High-Contrast Light**, and export GIS packages directly.

<p align="center">
  <img src="./docs/assets/demo-map-1440.png" alt="InfraSense AI Road Survey Workbench at 1440px showing the 800 m road alignment schematic, Top-3 ranked stretches (S02, S04, S06), and simulated method comparison" width="100%">
</p>

<details>
<summary>Inspect interactive Bypass Rule lab and mobile 390px view</summary>
<br>
<table>
  <tr>
    <td width="66%">
      <img src="./docs/assets/demo-bypass-1440.png" alt="Interactive Wheel-Path Bypass Rule diagram showing score 0.70 retained vs conventional 0.40 penalized alongside vertical acceleration window" width="100%">
      <sub><strong>Wheel-Path &amp; Bypass Rule:</strong> A pothole visible in frame (0.70 cam) with quiet vertical impact (0.12 g) between wheel tracks retains score 0.70 for repeat-pass review rather than being downgraded to 0.40.</sub>
    </td>
    <td width="34%">
      <img src="./docs/assets/demo-mobile-390.png" alt="Mobile 390px view of InfraSense AI Survey Workbench with zero horizontal overflow" width="100%">
      <sub><strong>390 px Mobile Layout:</strong> Single-column flow with EN / தமிழ் and Light Surface switches.</sub>
    </td>
  </tr>
</table>
</details>

---

## 60–90 Second Evaluator Walkthrough

<table>
  <tr>
    <td>
      <ol>
        <li>Open <a href="https://infrasenseai.online/demo"><strong>infrasenseai.online/demo</strong></a> (zero login, no camera or GPS prompt required).</li>
        <li>Step or press <strong>Play Pass</strong> across the <code>800 m</code> corridor (<code>S01</code>–<code>S08</code>) and click any stretch to compare <em>Repeated vision</em>, <em>Conventional fusion</em>, and <em>Wheel-aware fusion</em>.</li>
        <li>Open <strong>Wheel-Path &amp; Bypass Rule</strong> to test <em>Likely Bypass</em> (<code>0.70</code> cam / <code>0.12 g</code> → <code>0.70</code> retained vs <code>0.40</code> dropped), <em>Likely Crossing</em>, <em>Missing Signal</em>, and <em>Passenger Two-Track vs Illustrative Two-Wheeler</em> width.</li>
        <li>Click <strong>GeoJSON</strong>, <strong>KML</strong>, <strong>KMZ</strong>, or <strong>PDF</strong> to download field packages, or open the reproducible samples in <a href="./docs/QGIS_QUICKSTART.md">QGIS Quickstart</a>.</li>
      </ol>
    </td>
    <td width="165" align="center">
      <a href="https://infrasenseai.online/demo">
        <img src="./docs/assets/demo-qr.svg" alt="QR code opening https://infrasenseai.online/demo" width="136">
      </a>
      <br>
      <sub>Scan for <code>/demo</code></sub>
    </td>
  </tr>
</table>

---

## System Architecture

```mermaid
flowchart LR
    A["Smartphone Video &amp; IMU + GPS"] --> B["Detector &amp; Wheel-Path Projection"]
    B --> C{"Inside Wheel Swath &amp; Impact >= 0.45 g?"}
    C -- "Yes" --> D["Crossing Event (Immediate Priority 0.70+0.15)"]
    C -- "No, in bypassed gap" --> E["Candidate Retained (0.70, Awaiting Repeat)"]
    C -- "Telemetry missing / uncertain" --> F["Uncertain Signal Fallback (Identical Parity)"]
    D --> G["100 m Directional Corridor Ranking (Top-3 Budget)"]
    E --> G
    F --> G
    G --> H["Outputs: /demo Workbench, GeoJSON, KML, KMZ, Engineering PDF"]
```

---

## Verified Benchmarks & Simulation Comparison

All metrics originate in [`data/research-evidence.json`](./data/research-evidence.json), validated automatically by `node scripts/validate-research.mjs --check`, and mirrored identically in [`docs/RESULTS.md`](./docs/RESULTS.md) and [`/research`](https://infrasenseai.online/research). **Public datasets and synthetic corridor simulations are never blended or claimed as local road accuracy.**

<!-- BEGIN:RESULTS_TABLES -->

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

<!-- END:RESULTS_TABLES -->

---

## Road Survey Capabilities & Source Mapping

| Capability | Provenance & Scope | Implementation & Verification |
|---|---|---|
| **Three-Stretch Budget Selection** | Simulated (`16/20` vs `13/20`) across two `800 m` corridors | [`lib/wheelPathFusion.ts`](./lib/wheelPathFusion.ts) · [`tests/workbench.test.mjs`](./tests/workbench.test.mjs) |
| **Wheel-Path Bypass & Parity Rule** | Software rule (`0.70` retained vs `0.40` penalized; Python/TS parity) | [`research/fuse_and_rank.py`](./research/fuse_and_rank.py) · [`tests/test_ai_and_research.py`](./tests/test_ai_and_research.py) |
| **Zero-Login Survey Workbench** | Deterministic replay, 90s guided path, EN/தமிழ், Light/Dark | [`components/demo/SurveyWorkbench.tsx`](./components/demo/SurveyWorkbench.tsx) · [`app/demo/page.tsx`](./app/demo/page.tsx) |
| **GIS & Engineering Report Exports** | Validated GeoJSON, KML, KMZ (`PK` ZIP), standalone 1-page PDF | [`lib/geospatialExport.ts`](./lib/geospatialExport.ts) · [`docs/QGIS_QUICKSTART.md`](./docs/QGIS_QUICKSTART.md) |
| **Detector Class Safety** | Requires verified pothole/`D40` class; rejects generic COCO weights | [`ai-service/model_utils.py`](./ai-service/model_utils.py) · [`ai-service/main.py`](./ai-service/main.py) |
| **Optional ESP32 Bench/Field Logger** | 100 Hz IMU ADC telemetry packet logger + ThingSpeak relay (read-only UI) | [`iot/esp32_local_recorder.ino`](./iot/esp32_local_recorder.ino) · [`iot/README.md`](./iot/README.md) |

---

## Quick Start & Local Verification

### Prerequisites
- **Node.js `22+`** (supports native `--experimental-strip-types` test execution)
- **Python `3.12+`** (standard library for core unit tests; see `ai-service/requirements.txt` for YOLO/FastAPI inference)

### Run & Verify Locally

```bash
git clone https://github.com/SaqibAhmadBhat/infrasenseai.git
cd infrasenseai

# 1. Configure environment templates (never commit .env files)
cp .env.example .env.local
cp frontend/.env.example frontend/.env
cp ai-service/.env.example ai-service/.env

# 2. Install dependencies
npm ci
npm --prefix frontend ci

# 3. Run full validation suite (research sync, link hygiene, Python + Node tests, Vite & Next lint/build)
npm run verify

# 4. Start development server
npm run dev
# Visit http://localhost:3000/demo and http://localhost:3000/research
```

### Optional Hardware / Edge Inference Services
- **Python AI Service (`ai-service/`)**: See [`ai-service/.env.example`](./ai-service/.env.example) and supply trained pothole/`D40` weights (`MODEL_PATH`). Unlabelled or COCO-only checkpoints are refused intentionally.
- **ESP32 Accelerometer Node (`iot/`)**: See [`iot/README.md`](./iot/README.md) and [`iot/esp32_local_recorder.ino`](./iot/esp32_local_recorder.ino) for wiring, sampling rate verification, and Wi-Fi setup.
- **Docker / Render**: Configure secrets cleanly at runtime via environment variables (see [`docker-compose.yml`](./docker-compose.yml) and [`render.yaml`](./render.yaml)).

---

## Repository Structure

```text
infrasenseai/
├── app/                     # Next.js App Router (/demo, /research, /overview, /api/*)
├── components/demo/         # SurveyWorkbench, WheelPathDiagramSvg, TileMapPreview
├── content/ & config/       # Public company/roadmap copy & site metadata
├── data/                    # Versioned single source of truth (research-evidence.json)
├── docs/                    # Methodology, generated Results, QGIS quickstart, samples, assets
├── lib/                     # TS wheel-path fusion, GeoJSON/KML/KMZ/PDF exports, API auth guards
├── protocol/                # Frozen calibration schema (frozen_protocol_v1.json)
├── research/                # Python wheel-path geometry & encounter parity reference
├── ai-service/              # FastAPI detector wrapper with strict pothole/D40 verification
├── frontend/                # Vite React operational & citizen dashboard (built to public/app/)
├── iot/                     # ESP32 sketches & wiring notes
├── scripts/                 # Research validator, sample exporter, link/hygiene verifier
└── tests/                   # Python & Node 22 native TypeScript test suites
```

---

## Datasets, Models & Attribution

- **Chitholian Pothole Split**: Public close-up annotated frame subset (`133` images, `299` boxes).
- **RDD_2022India (`D40`)**: Public road-view subset (`1,166` images, `201` `D40` boxes; `1,017` images without `D40` labels — unlabelled images do not establish clean pavement).
- **External Checkpoints Benchmarked**: `vinothvikas` (trained on RDD splits including India), `peterhdd` (Roboflow public crops), plus RoadSens-4M v3 smartphone linear-acceleration corpus (`70` calibration / `26` held-out sessions). See [`docs/METHODOLOGY.md`](./docs/METHODOLOGY.md) for citation boundaries.

---

## Honest Limitations & Next Validation Steps

- **Zero paired road trials completed to date:** All `16/20` vs `13/20` corridor inspection gains come from deterministic `800 m` simulation corridors until calibrated two-pass smartphone + accelerometer field runs are recorded.
- **No depth/sonar measurements:** Defect depth estimation (mm) and acoustic/sonar sensing remain out of scope and are exported as explicit `null` fields.
- **Tamil localization notice:** Tamil terminology on `/demo` is engineering-assisted and awaiting native highway engineer terminology review.
- **Vehicle wheel-swath model:** Passenger two-track swath geometry uses calibrated vehicle dimensions; two-wheeler single-swath mode is illustrative only.

---

## Research Preservation & Citation

Long-term software, benchmark charts, and reproducibility artifacts are archived under reserved Zenodo DOI **`10.5281/zenodo.25728255`** ([https://doi.org/10.5281/zenodo.25728255](https://doi.org/10.5281/zenodo.25728255)) alongside [`CITATION.cff`](./CITATION.cff) (GitHub **Cite this repository** sidebar).

```bibtex
@software{bhat2026infrasenseai,
  author    = {Bhat, Saqib Ahmad},
  title     = {{InfraSense AI -- Smartphone-Based Intelligent Rural Road Survey}},
  year      = {2026},
  version   = {0.9.0},
  publisher = {InfraSense AI / Zenodo},
  doi       = {10.5281/zenodo.25728255},
  url       = {https://doi.org/10.5281/zenodo.25728255}
}
```

---

## Product Identity, Incubation & Governance

| Field | Value |
|---|---|
| **Name** | **Saqib Ahmad Bhat** ([ORCID: `0009-0003-9248-6174`](https://orcid.org/0009-0003-9248-6174)) |
| **Designation** | **Founder & Lead Architect** |
| **Product** | **InfraSense AI** |
| **Website** | [https://infrasenseai.online/](https://infrasenseai.online/) |
| **GitHub** | [https://github.com/SaqibAhmadBhat/infrasenseai](https://github.com/SaqibAhmadBhat/infrasenseai) |
| **Zenodo Archival DOI** | [`10.5281/zenodo.25728255`](https://doi.org/10.5281/zenodo.25728255) (Reserved DOI · CC-BY-4.0) |
| **Institutional Incubation** | GCE TIRUNELVELI Incubation Forum, Government College of Engineering, Tirunelveli – 627007 (`CIN:U88900TN2026NPL195679`) |
| **Enterprise Registration** | `UDYAM-JK-04-0054839` (Micro Enterprise) |

---

## Contributing & Security

- Contributions: [`CONTRIBUTING.md`](./CONTRIBUTING.md) · Changelog: [`CHANGELOG.md`](./CHANGELOG.md)
- Security disclosures: [`SECURITY.md`](./SECURITY.md)
- Direct Contact: [saqibahmadbhat885@gmail.com](mailto:saqibahmadbhat885@gmail.com) · [LinkedIn](https://www.linkedin.com/in/saqibahmadbhat/)

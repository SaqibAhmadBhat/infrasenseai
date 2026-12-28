# Changelog

All notable changes to InfraSense AI are documented in this file.

## [0.9.0] - 2026-12-29

### Added
- **Zero-Login Road Survey Workbench (`/demo`)**: Interactive top-3 road segment selector (`S01`–`S08`), bilingual `EN` / `தமிழ்` toggle, Dark / High-Contrast Light theme toggle, 90-second guided tour, schematic alignment map with optional lazy OSM tile layer and automatic offline fallback, illustrative monsoon hazard overlay, and deterministic pass playback.
- **Interactive Wheel-Path & Bypass Rule Diagram**: Vector explanation of wheel-track projection (`0.70 cam / 0.12 g` -> `0.70` candidate retained vs `0.40` penalized under conventional fusion) plus passenger vehicle two-track vs illustrative two-wheeler single-swath mode.
- **Field-Ready Geospatial & Engineering Exports**: Pure-TypeScript GeoJSON, KML, KMZ (`PK` ZIP container), and standalone 1-page Engineering Summary PDF generators (`lib/geospatialExport.ts`) alongside reproducible QGIS quickstart samples (`docs/samples/`).
- **Single-Source Research & Methodology Sync**: Added `data/research-evidence.json`, `scripts/validate-research.mjs`, `docs/METHODOLOGY.md`, `docs/RESULTS.md`, and `app/research/page.tsx` keeping public vision splits, RoadSens-4M motion benchmark, simulation runs (`16/20` vs `13/20` vs `16/20`), and pending paired field trials strictly separated.
- **Parity & Security Suites**: Added Python (`tests/test_ai_and_research.py`) and Node 22 native TypeScript (`tests/workbench.test.mjs`) test suites plus GitHub Actions CI workflow (`.github/workflows/ci.yml`).
- **ESP32 Local Bench/Field Logger**: Added [`iot/esp32_local_recorder.ino`](./iot/esp32_local_recorder.ino) and wiring/setup notes in [`iot/README.md`](./iot/README.md).

### Changed
- **Detector Class Integrity (`ai-service/`)**: Required verified pothole/`D40` class indices from custom checkpoints, selected highest-confidence eligible boxes rather than index `0`, and refused silent generic COCO weight fallback (`yolov8n.pt`).
- **Operational API & Portal Hardening**: Added server-side auth enforcement (`lib/serverAuth.ts`, `/api/auth/login`, `/api/auth/logout`), isolated Vite read-only preview sessions (`demo: true`) from mutations, and removed hardcoded client credentials and keys across `frontend/`, `ai-service/`, `iot/`, `render.yaml`, and `docker-compose.yml`.
- **Vite Bundle Lint Cleanliness**: Resolved all 36 ESLint errors and 9 warnings in `frontend/` and rebuilt `public/app/`.

# Opening Sample Survey Exports in QGIS

InfraSense AI exports selected road stretches and linked records in standard **GeoJSON** (`.geojson`), **KML** (`.kml`), and **KMZ** (`.kmz`) formats.

Portable sample files checked into this repository:

- `docs/samples/infrasense-sample-corridor.geojson`
- `docs/samples/infrasense-sample-corridor.kml`
- `docs/samples/infrasense-sample-corridor.kmz`

> **Provenance note:** Sample files carry `provenance: "SIMULATED_CORRIDOR"` / `"ANNOTATED_EXAMPLE"` and `depthMm: null` (unmeasured). Do not present simulated stretches as verified district road surveys.

---

## Steps in QGIS (3.28+ / 3.34+)

1. Open **QGIS Desktop**.
2. Go to **Layer -> Add Layer -> Add Vector Layer...** (`Ctrl+Shift+V` / `Cmd+Shift+V`).
3. Under **Source -> Vector Dataset(s)**, select `docs/samples/infrasense-sample-corridor.geojson` (or `.kml` / `.kmz`).
4. Click **Add**. When prompted to choose sublayers:
   - Load both the **LineString** layer (selected `100 m` road stretches, ranked `#1–#3`) and the **Point** layer (defects and annotated roadside assets).
5. Right-click either layer -> **Open Attribute Table** to inspect `segmentId`, `lengthM`, `sampleWidthM`, `coveragePct`, `passCount`, `wheelPathCase`, `peakAccelG`, `depthMm`, and `provenance`.
6. Optionally add a base map (`XYZ Tiles -> OpenStreetMap`) or inspect standalone without external tiles.

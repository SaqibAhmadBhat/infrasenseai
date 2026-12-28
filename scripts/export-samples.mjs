#!/usr/bin/env node
/**
 * Generate portable QGIS sample exports (.geojson, .kml, .kmz) from the
 * canonical simulated corridor selector so repository docs and tests stay aligned.
 */

import fs from "node:fs";
import path from "node:path";
import { buildSelectedCorridorExportPayload } from "../lib/surveyCorridors.ts";
import {
  buildGeoJsonExport,
  buildKmlExport,
  buildKmzBytes,
} from "../lib/geospatialExport.ts";

const ROOT = path.resolve(import.meta.dirname, "..");
const OUT_DIR = path.join(ROOT, "docs", "samples");
fs.mkdirSync(OUT_DIR, { recursive: true });

const payload = buildSelectedCorridorExportPayload("CORR-SIM-01", "D_fusion_wheel_path");
const geojson = JSON.stringify(buildGeoJsonExport(payload), null, 2) + "\n";
const kml = buildKmlExport(payload);
const kmz = buildKmzBytes(kml);

fs.writeFileSync(path.join(OUT_DIR, "infrasense-sample-corridor.geojson"), geojson, "utf8");
fs.writeFileSync(path.join(OUT_DIR, "infrasense-sample-corridor.kml"), kml, "utf8");
fs.writeFileSync(path.join(OUT_DIR, "infrasense-sample-corridor.kmz"), kmz);

console.log("Generated portable QGIS sample exports in docs/samples/");

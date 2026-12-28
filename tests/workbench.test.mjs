#!/usr/bin/env node
/**
 * Unit & parity test suite for TypeScript wheel-path fusion, corridor ranking,
 * GPS alignment length calculation, and GeoJSON/KML/KMZ exports using Node 22 native TS.
 */

import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { execFileSync } from "node:child_process";

import {
  computeAlignmentLengthMeters,
  evaluateWheelSwath,
  scoreEncounterRule,
} from "../lib/wheelPathFusion.ts";
import {
  buildEngineeringPdfBytes,
  buildGeoJsonExport,
  buildKmlExport,
  buildKmzBytes,
} from "../lib/geospatialExport.ts";
import {
  BENCHMARK_NUMBERS,
  buildSelectedCorridorExportPayload,
  rankCorridorSegments,
} from "../lib/surveyCorridors.ts";

const ROOT = path.resolve(import.meta.dirname, "..");
const EVIDENCE = JSON.parse(fs.readFileSync(path.join(ROOT, "data", "research-evidence.json"), "utf8"));

test("TypeScript rule matches software example and Python parity on bypass, crossing, and fallback", () => {
  const ex = EVIDENCE.simulationComparison.softwareRuleExample;

  const swathBypass = evaluateWheelSwath({
    yCenterM: 0.05,
    defectWidthM: 0.4,
    gpsReliable: true,
    pitchReliable: true,
    speedMps: 9.2,
    profile: "two_track_corridor",
  });
  assert.equal(swathBypass.caseLabel, "LIKELY_BYPASS");

  const bypassC = scoreEncounterRule(
    {
      cameraConfidence: ex.cameraScore,
      wheelPathCase: swathBypass.caseLabel,
      vibStreamHealthy: true,
      vibPeakG: ex.bypassPeakG,
      vibSharpImpact: false,
      vibHumpLike: false,
    },
    "C_fusion_no_wheel_path"
  );
  const bypassD = scoreEncounterRule(
    {
      cameraConfidence: ex.cameraScore,
      wheelPathCase: swathBypass.caseLabel,
      vibStreamHealthy: true,
      vibPeakG: ex.bypassPeakG,
      vibSharpImpact: false,
      vibHumpLike: false,
    },
    "D_fusion_wheel_path"
  );
  assert.equal(bypassC.decisionScore, ex.conventionalScoreOnBypass);
  assert.equal(bypassD.decisionScore, ex.wheelAwareScoreOnBypass);
  assert.equal(bypassC.candidateRetained, false);
  assert.equal(bypassD.candidateRetained, true);
  assert.equal(bypassD.issuedAlert, false);

  // Two-wheeler single-path illustration explicitly stays single track (no right track)
  const twoWheeler = evaluateWheelSwath({
    yCenterM: 0.8,
    defectWidthM: 0.35,
    gpsReliable: true,
    pitchReliable: true,
    speedMps: 8.0,
    profile: "single_path_two_wheeler_illustrative",
  });
  assert.equal(twoWheeler.rightWheelRangeM, null);
  assert.equal(twoWheeler.caseLabel, "LIKELY_BYPASS");

  // Missing telemetry fallback gives exact C vs D parity
  const missC = scoreEncounterRule(
    {
      cameraConfidence: 0.7,
      wheelPathCase: "LIKELY_CROSSING",
      vibStreamHealthy: false,
      vibPeakG: null,
      vibSharpImpact: false,
      vibHumpLike: false,
      uncertaintyReason: "vibration_gap",
    },
    "C_fusion_no_wheel_path"
  );
  const missD = scoreEncounterRule(
    {
      cameraConfidence: 0.7,
      wheelPathCase: "LIKELY_CROSSING",
      vibStreamHealthy: false,
      vibPeakG: null,
      vibSharpImpact: false,
      vibHumpLike: false,
      uncertaintyReason: "vibration_gap",
    },
    "D_fusion_wheel_path"
  );
  assert.deepEqual({ ...missC, method: "parity" }, { ...missD, method: "parity" });
  assert.equal(missD.fallbackUsed, true);
  assert.equal(missD.issuedAlert, false);
});

test("GPS alignment rejects (0,0) and stale fixes while measuring Haversine length", () => {
  const res = computeAlignmentLengthMeters([
    { lat: 8.181, lon: 77.412, fixAgeS: 0.2 },
    { lat: 0.0, lon: 0.0, fixAgeS: 0.2 }, // invalid
    { lat: 8.181899, lon: 77.412, fixAgeS: 5.5 }, // stale
    { lat: 8.182799, lon: 77.412, fixAgeS: 0.3 }, // valid ~200m
  ]);
  assert.equal(res.invalidCoordCount, 1);
  assert.equal(res.staleFixCount, 1);
  assert.equal(res.validPointCount, 2);
  assert.ok(res.totalLengthM > 195 && res.totalLengthM < 205, `Unexpected length ${res.totalLengthM}`);
});

test("GeoJSON, KML, and KMZ exports parse cleanly and preserve metadata & null unmeasured fields", () => {
  const payload = {
    title: "Corridor Export Test",
    corridorId: "CORR-SIM-01",
    methodId: "D_fusion_wheel_path",
    methodLabel: "Wheel-aware fusion",
    provenanceLabel: "SIMULATED_CORRIDOR",
    generatedAtIso: "2026-12-28T00:00:00.000Z",
    sampleDate: "2026-12-11 (Synthetic Sample)",
    units: { length: "m", width: "m", acceleration: "g", depth: "mm (unmeasured / null)", coordinates: "WGS84" },
    segments: [
      {
        segmentId: "SIM1-NB-S02",
        corridorId: "CORR-SIM-01",
        direction: "NB",
        rank: 1,
        selectedInBudget: true,
        lengthM: 100.0,
        widthM: 7.2,
        widthBasis: "Sample calibrated projection",
        coveragePct: 100,
        passCount: 3,
        referenceSiteCount: 3,
        detectedCandidateCount: 3,
        reviewStatus: "Selected",
        waypoints: [
          [77.412, 8.181899],
          [77.412, 8.182799],
        ],
      },
    ],
    features: [
      {
        id: "SIM1-E04",
        segmentId: "SIM1-NB-S02",
        category: "defect",
        featureType: "Pothole",
        implementationStatus: "active_class",
        lat: 8.18251,
        lon: 77.412,
        wheelPathCase: "LIKELY_BYPASS",
        cameraScore: 0.7,
        peakAccelG: 0.12,
        depthMm: null,
        passCount: 3,
        reviewStatus: "Signature Bypass Example",
        sourceProvenance: "SIMULATED_CORRIDOR",
      },
    ],
  };

  const gj = buildGeoJsonExport(payload);
  assert.equal(gj.type, "FeatureCollection");
  assert.equal(gj.features.length, 2);
  assert.equal(gj.features[0].geometry.type, "LineString");
  assert.equal(gj.features[1].geometry.type, "Point");
  assert.equal(gj.features[1].properties.depthMm, null);
  assert.equal(gj.features[1].properties.provenance, "SIMULATED_CORRIDOR");

  const kml = buildKmlExport(payload);
  assert.ok(kml.includes("<kml xmlns=\"http://www.opengis.net/kml/2.2\">"));
  assert.ok(kml.includes("SIM1-NB-S02"));
  assert.ok(kml.includes("<LineString>"));
  assert.ok(kml.includes("<Point>"));
  assert.ok(kml.includes("unmeasured"));

  const kmzBytes = buildKmzBytes(kml);
  const tmpKmz = path.join(ROOT, ".tmp-test-export.kmz");
  fs.writeFileSync(tmpKmz, kmzBytes);
  try {
    const out = execFileSync(
      "python3",
      [
        "-c",
        `import zipfile, xml.etree.ElementTree as ET; z=zipfile.ZipFile('${tmpKmz}'); assert z.namelist()==['doc.kml']; ET.fromstring(z.read('doc.kml')); print('KMZ_VALID')`,
      ],
      { encoding: "utf8" }
    );
    assert.ok(out.includes("KMZ_VALID"));
  } finally {
    fs.unlinkSync(tmpKmz);
  }

  const pdfBytes = buildEngineeringPdfBytes(payload);
  const pdfText = new TextDecoder().decode(pdfBytes);
  assert.ok(pdfText.startsWith("%PDF-1.4"));
  assert.ok(pdfText.includes("SIMULATED_CORRIDOR"));
  assert.ok(pdfText.includes("SIM1-NB-S02"));
  assert.ok(pdfText.includes("%%EOF"));
});

test("Corridor top-3 segment rankings reproduce exact simulation outcomes (16/20, 13/20, 16/20)", () => {
  const c1A = rankCorridorSegments("CORR-SIM-01", "A_repeated_camera");
  const c1C = rankCorridorSegments("CORR-SIM-01", "C_fusion_no_wheel_path");
  const c1D = rankCorridorSegments("CORR-SIM-01", "D_fusion_wheel_path");
  assert.equal(c1A.selectedReferenceSites, 8);
  assert.equal(c1C.selectedReferenceSites, 6);
  assert.equal(c1D.selectedReferenceSites, 8);

  const c2A = rankCorridorSegments("CORR-SIM-02", "A_repeated_camera");
  const c2C = rankCorridorSegments("CORR-SIM-02", "C_fusion_no_wheel_path");
  const c2D = rankCorridorSegments("CORR-SIM-02", "D_fusion_wheel_path");
  assert.equal(c2A.selectedReferenceSites, 8);
  assert.equal(c2C.selectedReferenceSites, 7);
  assert.equal(c2D.selectedReferenceSites, 8);

  const exported = buildSelectedCorridorExportPayload("CORR-SIM-01", "D_fusion_wheel_path");
  assert.equal(exported.segments.length, 3);
  assert.equal(exported.provenanceLabel, "SIMULATED_CORRIDOR");
  assert.equal(BENCHMARK_NUMBERS.archivalRecord.doi, "10.5281/zenodo.25728255");
  assert.equal(BENCHMARK_NUMBERS.archivalRecord.orcid, "0009-0003-9248-6174");
});

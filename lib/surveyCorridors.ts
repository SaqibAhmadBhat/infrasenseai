import evidenceData from "@/data/research-evidence.json";
import {
  computeAlignmentLengthMeters,
  evaluateWheelSwath,
  scoreEncounterRule,
  type EncounterInput,
  type EvaluationMethodId,
  type VehicleGeometryProfile,
  type WheelPathCase,
} from "@/lib/wheelPathFusion";
import type {
  ExportFeatureRecord,
  ExportSegmentRecord,
  SurveyExportPayload,
} from "@/lib/geospatialExport";

export type CorridorId = "CORR-SIM-01" | "CORR-SIM-02";

export interface SurveyWaypoint {
  chainageM: number;
  lat: number;
  lon: number;
  fixAgeS: number;
  hdop: number;
  speedMps: number;
}

export interface SurveyEvent {
  id: string;
  corridorId: CorridorId;
  segmentId: string;
  chainageM: number;
  passHistory: string;
  passCount: number;
  category: "defect" | "road_asset";
  featureType:
    | "Pothole"
    | "Crack"
    | "Edge damage"
    | "Waterlogging"
    | "Streetlight"
    | "Bus stop"
    | "Culvert"
    | "Drain"
    | "Road sign";
  implementationStatus: "active_class" | "annotated_example" | "road_asset_example";
  sourceProvenance: "SIMULATED_CORRIDOR" | "ANNOTATED_EXAMPLE";
  lat: number;
  lon: number;
  xAheadM: number | null;
  yLateralM: number | null;
  defectWidthM: number | null;
  cameraConfidence: number;
  vibPeakG: number | null;
  vibStreamHealthy: boolean;
  vibSharpImpact: boolean;
  vibHumpLike: boolean;
  timingWindowUsable: boolean;
  uncertaintyReason: string;
  wheelPathCase: WheelPathCase;
  waveTraceG: number[];
  expectedWindowIdx: [number, number];
  reviewStatus: string;
  notes: string;
}

export interface SurveySegment {
  corridorId: CorridorId;
  segmentId: string;
  index: number;
  direction: "NB" | "EB";
  chainageStartM: number;
  chainageEndM: number;
  lengthM: number;
  sampleWidthM: number;
  widthBasis: string;
  coveragePct: number;
  passCount: number;
  referencePotholeSites: number;
  monsoonWaterloggingRisk: "low" | "moderate" | "elevated";
  waypoints: Array<[number, number]>; // [lon, lat]
}

export interface CorridorDataset {
  id: CorridorId;
  title: string;
  titleTa: string;
  direction: "NB" | "EB";
  provenanceLabel: string;
  sampleDate: string;
  passesRecorded: number;
  referenceSiteCount: number;
  waypoints: SurveyWaypoint[];
  computedLengthM: number;
  gpsQualitySummary: {
    validPoints: number;
    totalPoints: number;
    staleFixCount: number;
    invalidCoordCount: number;
  };
  segments: SurveySegment[];
  events: SurveyEvent[];
}

export interface RankedSegmentSummary extends SurveySegment {
  rank: number;
  selectedInBudget: boolean;
  retainedSiteCount: number;
  meanRuleScore: number;
  reviewStatus: string;
}

function buildLinearCorridorWaypoints(
  originLat: number,
  originLon: number,
  dLatPerM: number,
  dLonPerM: number
): SurveyWaypoint[] {
  const pts: SurveyWaypoint[] = [];
  for (let m = 0; m <= 800; m += 25) {
    // Deterministic smooth speed profile 8.4 - 10.2 m/s and healthy 1.1 - 1.3 HDOP
    const speedMps = Number((9.2 + Math.sin(m / 110) * 0.8).toFixed(2));
    const fixAgeS = m === 550 ? 0.8 : Number((0.25 + ((m % 100) / 100) * 0.35).toFixed(2));
    pts.push({
      chainageM: m,
      lat: Number((originLat + m * dLatPerM).toFixed(6)),
      lon: Number((originLon + m * dLonPerM).toFixed(6)),
      fixAgeS,
      hdop: Number((1.1 + (m % 75) * 0.004).toFixed(2)),
      speedMps,
    });
  }
  return pts;
}

function makeWaveTrace(
  kind: "bypass" | "crossing_hit" | "hump" | "missing" | "normal"
): number[] {
  // 21 samples spanning [-1.0s .. +1.0s] around window center (indices 7..13 = expected axle window)
  if (kind === "missing") return [];
  const base = [0.06, 0.08, 0.07, 0.09, 0.08, 0.07, 0.09, 0.1, 0.08, 0.09, 0.11, 0.09, 0.08, 0.09, 0.08, 0.07, 0.08, 0.09, 0.07, 0.08, 0.06];
  if (kind === "bypass") {
    base[9] = 0.12;
    base[10] = 0.12;
    base[11] = 0.1;
    return base;
  }
  if (kind === "crossing_hit") {
    base[8] = 0.58;
    base[9] = 1.26;
    base[10] = 0.74;
    base[11] = 0.29;
    return base;
  }
  if (kind === "hump") {
    for (let i = 6; i <= 14; i++) base[i] = 0.62;
    base[10] = 0.72;
    return base;
  }
  return base;
}

function sliceSegmentWaypoints(waypoints: SurveyWaypoint[], startM: number, endM: number): Array<[number, number]> {
  return waypoints
    .filter((w) => w.chainageM >= startM && w.chainageM <= endM)
    .map((w) => [w.lon, w.lat]);
}

function coordAtChainage(waypoints: SurveyWaypoint[], m: number): [number, number] {
  const first = waypoints[0];
  const last = waypoints[waypoints.length - 1];
  const frac = Math.min(1, Math.max(0, m / 800));
  return [
    Number((first.lat + (last.lat - first.lat) * frac).toFixed(6)),
    Number((first.lon + (last.lon - first.lon) * frac).toFixed(6)),
  ];
}

// Approximately 100 m steps along Northbound (~0.00000899 deg lat/m) and Eastbound (~0.00000909 deg lon/m)
const CORR1_WP = buildLinearCorridorWaypoints(8.181, 77.412, 0.000008993, 0.0);
const CORR2_WP = buildLinearCorridorWaypoints(8.191, 77.422, 0.0, 0.00000909);

function buildSegments(
  corridorId: CorridorId,
  direction: "NB" | "EB",
  waypoints: SurveyWaypoint[],
  refsBySeg: number[],
  widths: number[],
  covs: number[],
  monsoonRisks: Array<"low" | "moderate" | "elevated">
): SurveySegment[] {
  const prefix = corridorId === "CORR-SIM-01" ? "SIM1" : "SIM2";
  return Array.from({ length: 8 }, (_, idx) => {
    const startM = idx * 100;
    const endM = startM + 100;
    const segPts = sliceSegmentWaypoints(waypoints, startM, endM);
    const lengthStats = computeAlignmentLengthMeters(
      segPts.map(([lon, lat]) => ({ lat, lon, fixAgeS: 0.3 }))
    );
    return {
      corridorId,
      segmentId: `${prefix}-${direction}-S0${idx + 1}`,
      index: idx + 1,
      direction,
      chainageStartM: startM,
      chainageEndM: endM,
      lengthM: lengthStats.totalLengthM,
      sampleWidthM: widths[idx],
      widthBasis: `Sample lane width from calibrated camera projection (fx=920 px, h=1.85 m, pitch=12 deg)`,
      coveragePct: covs[idx],
      passCount: covs[idx] < 100 ? 2 : 3,
      referencePotholeSites: refsBySeg[idx],
      monsoonWaterloggingRisk: monsoonRisks[idx],
      waypoints: segPts,
    };
  });
}

function makeEvent(
  id: string,
  corridorId: CorridorId,
  waypoints: SurveyWaypoint[],
  segmentId: string,
  chainageM: number,
  passCount: number,
  passHistory: string,
  category: "defect" | "road_asset",
  featureType: SurveyEvent["featureType"],
  implementationStatus: SurveyEvent["implementationStatus"],
  cameraConfidence: number,
  xAheadM: number | null,
  yLateralM: number | null,
  defectWidthM: number | null,
  vibPeakG: number | null,
  vibStreamHealthy: boolean,
  vibHumpLike: boolean,
  timingWindowUsable: boolean,
  uncertaintyReason: string,
  reviewStatus: string,
  notes: string
): SurveyEvent {
  const [lat, lon] = coordAtChainage(waypoints, chainageM);
  const wp = evaluateWheelSwath({
    yCenterM: yLateralM,
    defectWidthM,
    gpsReliable: !uncertaintyReason.includes("gps"),
    pitchReliable: !uncertaintyReason.includes("pitch"),
    speedMps: 9.2,
    profile: "two_track_corridor",
  });
  const wheelPathCase: WheelPathCase =
    !vibStreamHealthy || !timingWindowUsable || wp.caseLabel === "UNCERTAIN_PATH_OR_TELEMETRY"
      ? "UNCERTAIN_PATH_OR_TELEMETRY"
      : wp.caseLabel;
  const waveKind = !vibStreamHealthy
    ? "missing"
    : vibHumpLike
      ? "hump"
      : vibPeakG !== null && vibPeakG >= 0.45
        ? "crossing_hit"
        : vibPeakG !== null && vibPeakG < 0.45 && wheelPathCase === "LIKELY_BYPASS"
          ? "bypass"
          : "normal";

  return {
    id,
    corridorId,
    segmentId,
    chainageM,
    passCount,
    passHistory,
    category,
    featureType,
    implementationStatus,
    sourceProvenance: implementationStatus === "active_class" ? "SIMULATED_CORRIDOR" : "ANNOTATED_EXAMPLE",
    lat,
    lon,
    xAheadM,
    yLateralM,
    defectWidthM,
    cameraConfidence,
    vibPeakG,
    vibStreamHealthy,
    vibSharpImpact: Boolean(vibStreamHealthy && !vibHumpLike && vibPeakG !== null && vibPeakG >= 0.45),
    vibHumpLike,
    timingWindowUsable,
    uncertaintyReason,
    wheelPathCase,
    waveTraceG: makeWaveTrace(waveKind),
    expectedWindowIdx: [7, 13],
    reviewStatus,
    notes,
  };
}

const CORR1_EVENTS: SurveyEvent[] = [
  makeEvent("SIM1-E01", "CORR-SIM-01", CORR1_WP, "SIM1-NB-S01", 45, 3, "P1|P2|P3", "defect", "Pothole", "active_class", 0.84, 10.5, 1.02, 0.48, 1.26, true, false, true, "", "Corroborated (Crossing)", "Left/right wheel strike verified across 3 passes."),
  makeEvent("SIM1-E02", "CORR-SIM-01", CORR1_WP, "SIM1-NB-S02", 125, 3, "P1|P2|P3", "defect", "Pothole", "active_class", 0.78, 9.8, -1.04, 0.52, 1.31, true, false, true, "", "Corroborated (Crossing)", "Outer track impact registered across all 3 passes."),
  makeEvent("SIM1-E03", "CORR-SIM-01", CORR1_WP, "SIM1-NB-S02", 142, 3, "P1|P2|P3", "defect", "Pothole", "active_class", 0.79, 9.6, 1.00, 0.44, 1.18, true, false, true, "", "Corroborated (Crossing)", "Right wheel track crossing aligned with sharp spike."),
  makeEvent("SIM1-E04", "CORR-SIM-01", CORR1_WP, "SIM1-NB-S02", 168, 3, "P1|P2|P3", "defect", "Pothole", "active_class", 0.70, 10.5, 0.05, 0.40, 0.12, true, false, true, "", "Signature Bypass Example", "Straddled between tires (0.12 g < 0.45 g). Conventional fusion drops score to 0.40; wheel-aware fusion retains 0.70 for repeat review."),
  makeEvent("SIM1-E05", "CORR-SIM-01", CORR1_WP, "SIM1-NB-S04", 320, 3, "P1|P2|P3", "defect", "Pothole", "active_class", 0.71, 10.2, 0.08, 0.36, 0.12, true, false, true, "", "Corroborated Bypass", "Near centerline bypass preserved without negative vibration penalty."),
  makeEvent("SIM1-E06", "CORR-SIM-01", CORR1_WP, "SIM1-NB-S04", 352, 3, "P1|P2|P3", "defect", "Pothole", "active_class", 0.69, 9.9, 0.02, 0.38, 0.14, true, false, true, "", "Corroborated Bypass", "Mid-lane pothole bypassed by wheel swath."),
  makeEvent("SIM1-E07", "CORR-SIM-01", CORR1_WP, "SIM1-NB-S04", 384, 3, "P1|P2|P3", "defect", "Pothole", "active_class", 0.67, 10.8, 0.10, 0.36, 0.11, true, false, true, "", "Corroborated Bypass", "Clustered shoulder-edge bypass visible across 3 passes."),
  makeEvent("SIM1-E08", "CORR-SIM-01", CORR1_WP, "SIM1-NB-S05", 455, 1, "P1", "defect", "Waterlogging", "annotated_example", 0.68, 8.9, -0.80, 0.90, 0.72, true, true, true, "hump_like_sustained_pulse", "Annotated Example (Hump / Pulse Filtered)", "Sustained >0.35 s heave pulse triggers speed-hump waveform penalty."),
  makeEvent("SIM1-E09", "CORR-SIM-01", CORR1_WP, "SIM1-NB-S06", 535, 3, "P1|P2|P3", "defect", "Pothole", "active_class", 0.68, 8.8, -1.00, 0.48, null, false, false, false, "unusable_vibration_telemetry", "Parity Fallback Preserved", "Pass 2 had a vibration timing gap; both C and D preserve 0.68 identically without emitting an immediate alert."),
  makeEvent("SIM1-E10", "CORR-SIM-01", CORR1_WP, "SIM1-NB-S06", 572, 2, "P1|P2", "defect", "Pothole", "active_class", 0.76, 9.4, 0.98, 0.45, 1.09, true, false, true, "", "Corroborated (Crossing)", "Crossed in passes 1 & 2."),
  makeEvent("SIM1-E11", "CORR-SIM-01", CORR1_WP, "SIM1-NB-S07", 645, 3, "P1|P2|P3", "defect", "Pothole", "active_class", 0.82, 10.1, -1.02, 0.50, 1.13, true, false, true, "", "Corroborated (Crossing)", "Verified reference crossing in Segment 7."),
  // Annotated non-pothole defects & roadside assets for full taxonomy completeness
  makeEvent("SIM1-A01", "CORR-SIM-01", CORR1_WP, "SIM1-NB-S02", 180, 2, "P1|P2", "defect", "Crack", "annotated_example", 0.66, 8.5, 0.60, 0.30, 0.14, true, false, true, "", "Annotated Example", "Alligator crack (D20 class example — unimplemented in single-class baseline)."),
  makeEvent("SIM1-A02", "CORR-SIM-01", CORR1_WP, "SIM1-NB-S03", 230, 3, "P1|P2|P3", "defect", "Edge damage", "annotated_example", 0.74, 9.0, 2.90, 0.45, null, true, false, true, "", "Annotated Example", "Pavement edge ravelling at culvert approach (annotated sample only)."),
  makeEvent("SIM1-A03", "CORR-SIM-01", CORR1_WP, "SIM1-NB-S03", 250, 3, "P1|P2|P3", "road_asset", "Culvert", "road_asset_example", 0.90, 12.0, 3.10, null, null, true, false, true, "", "Asset Inventory Example", "Culvert wing-wall narrowing sample carriageway from 7.2 m to 6.4 m."),
  makeEvent("SIM1-A04", "CORR-SIM-01", CORR1_WP, "SIM1-NB-S02", 115, 3, "P1|P2|P3", "road_asset", "Bus stop", "road_asset_example", 0.88, 11.2, 3.30, null, null, true, false, true, "", "Asset Inventory Example", "Annotated bus shelter stop bay example."),
  makeEvent("SIM1-A05", "CORR-SIM-01", CORR1_WP, "SIM1-NB-S04", 312, 3, "P1|P2|P3", "road_asset", "Streetlight", "road_asset_example", 0.85, 14.0, 3.40, null, null, true, false, true, "", "Asset Inventory Example", "Annotated streetlight pole asset record."),
  makeEvent("SIM1-A06", "CORR-SIM-01", CORR1_WP, "SIM1-NB-S06", 510, 3, "P1|P2|P3", "road_asset", "Drain", "road_asset_example", 0.82, 9.0, -3.20, null, null, true, false, true, "", "Asset Inventory Example", "Annotated roadside stormwater drain inlet."),
  makeEvent("SIM1-A07", "CORR-SIM-01", CORR1_WP, "SIM1-NB-S02", 155, 3, "P1|P2|P3", "road_asset", "Road sign", "road_asset_example", 0.91, 13.0, 3.20, null, null, true, false, true, "", "Asset Inventory Example", "Annotated warning sign inventory entry."),
];

const CORR2_EVENTS: SurveyEvent[] = [
  makeEvent("SIM2-E01", "CORR-SIM-02", CORR2_WP, "SIM2-EB-S01", 55, 3, "P1|P2|P3", "defect", "Pothole", "active_class", 0.81, 10.2, 1.00, 0.45, 1.24, true, false, true, "", "Corroborated (Crossing)", "Verified crossing in Segment 1."),
  makeEvent("SIM2-E02", "CORR-SIM-02", CORR2_WP, "SIM2-EB-S03", 220, 3, "P1|P2|P3", "defect", "Pothole", "active_class", 0.84, 9.9, -1.03, 0.48, 1.29, true, false, true, "", "Corroborated (Crossing)", "Crossing defect in Segment 3."),
  makeEvent("SIM2-E03", "CORR-SIM-02", CORR2_WP, "SIM2-EB-S03", 240, 3, "P1|P2|P3", "defect", "Pothole", "active_class", 0.70, 10.4, 0.04, 0.40, 0.12, true, false, true, "", "Corroborated Bypass", "Centerline pothole bypassed on all 3 runs."),
  makeEvent("SIM2-E04", "CORR-SIM-02", CORR2_WP, "SIM2-EB-S03", 262, 3, "P1|P2|P3", "defect", "Pothole", "active_class", 0.69, 10.1, -0.02, 0.36, 0.13, true, false, true, "", "Corroborated Bypass", "Mid-lane depression bypassed across 3 passes."),
  makeEvent("SIM2-E05", "CORR-SIM-02", CORR2_WP, "SIM2-EB-S03", 282, 3, "P1|P2|P3", "defect", "Pothole", "active_class", 0.70, 10.6, 0.08, 0.38, 0.11, true, false, true, "", "Corroborated Bypass", "Bypassed pothole kept by wheel-aware rule."),
  makeEvent("SIM2-E06", "CORR-SIM-02", CORR2_WP, "SIM2-EB-S04", 355, 1, "P2", "defect", "Pothole", "active_class", 0.67, 10.0, 0.05, 0.36, 0.12, true, false, true, "", "Candidate Awaiting Repeat", "Single-pass bypass remains unissued candidate."),
  makeEvent("SIM2-E07", "CORR-SIM-02", CORR2_WP, "SIM2-EB-S05", 435, 3, "P1|P2|P3", "defect", "Pothole", "active_class", 0.79, 9.7, 1.02, 0.44, 1.17, true, false, true, "", "Corroborated (Crossing)", "Verified crossing in Segment 5."),
  makeEvent("SIM2-E08", "CORR-SIM-02", CORR2_WP, "SIM2-EB-S05", 470, 3, "P1|P2|P3", "defect", "Pothole", "active_class", 0.79, 9.8, -1.01, 0.46, 1.21, true, false, true, "", "Corroborated (Crossing)", "Verified crossing in Segment 5."),
  makeEvent("SIM2-E09", "CORR-SIM-02", CORR2_WP, "SIM2-EB-S07", 635, 3, "P1|P2|P3", "defect", "Pothole", "active_class", 0.70, 10.3, 0.03, 0.38, 0.12, true, false, true, "", "Corroborated Bypass", "Segment 7 bypass preserved for corroboration."),
  makeEvent("SIM2-E10", "CORR-SIM-02", CORR2_WP, "SIM2-EB-S07", 670, 3, "P1|P2|P3", "defect", "Pothole", "active_class", 0.69, 10.1, -0.05, 0.36, 0.13, true, false, true, "", "Corroborated Bypass", "Segment 7 bypass preserved for corroboration."),
  makeEvent("SIM2-A01", "CORR-SIM-02", CORR2_WP, "SIM2-EB-S03", 250, 3, "P1|P2|P3", "defect", "Waterlogging", "annotated_example", 0.72, 9.5, -2.6, 1.4, null, true, false, true, "", "Annotated Example", "Shoulder drainage pooling example (illustrative)."),
  makeEvent("SIM2-A02", "CORR-SIM-02", CORR2_WP, "SIM2-EB-S05", 450, 3, "P1|P2|P3", "road_asset", "Streetlight", "road_asset_example", 0.87, 13.5, 3.2, null, null, true, false, true, "", "Asset Inventory Example", "Annotated streetlight pole record."),
];

export const SIMULATED_CORRIDORS: Record<CorridorId, CorridorDataset> = {
  "CORR-SIM-01": {
    id: "CORR-SIM-01",
    title: "Simulated Corridor 1 (Northbound 800 m)",
    titleTa: "மாதிரி வழித்தடம் 1 (வடக்கு 800 மீ)",
    direction: "NB",
    provenanceLabel: "SIMULATED_CORRIDOR",
    sampleDate: "2026-12-11 (Synthetic Sample)",
    passesRecorded: 3,
    referenceSiteCount: 10,
    waypoints: CORR1_WP,
    computedLengthM: computeAlignmentLengthMeters(CORR1_WP).totalLengthM,
    gpsQualitySummary: (() => {
      const s = computeAlignmentLengthMeters(CORR1_WP);
      return {
        validPoints: s.validPointCount,
        totalPoints: s.pointCount,
        staleFixCount: s.staleFixCount,
        invalidCoordCount: s.invalidCoordCount,
      };
    })(),
    segments: buildSegments(
      "CORR-SIM-01",
      "NB",
      CORR1_WP,
      [1, 3, 0, 3, 0, 2, 1, 0],
      [7.2, 7.2, 6.4, 7.0, 7.0, 6.8, 7.2, 7.2],
      [100, 100, 100, 100, 100, 98.8, 100, 100],
      ["low", "elevated", "elevated", "moderate", "low", "moderate", "low", "low"]
    ),
    events: CORR1_EVENTS,
  },
  "CORR-SIM-02": {
    id: "CORR-SIM-02",
    title: "Simulated Corridor 2 (Eastbound 800 m)",
    titleTa: "மாதிரி வழித்தடம் 2 (கிழக்கு 800 மீ)",
    direction: "EB",
    provenanceLabel: "SIMULATED_CORRIDOR",
    sampleDate: "2026-12-11 (Synthetic Sample)",
    passesRecorded: 3,
    referenceSiteCount: 10,
    waypoints: CORR2_WP,
    computedLengthM: computeAlignmentLengthMeters(CORR2_WP).totalLengthM,
    gpsQualitySummary: (() => {
      const s = computeAlignmentLengthMeters(CORR2_WP);
      return {
        validPoints: s.validPointCount,
        totalPoints: s.pointCount,
        staleFixCount: s.staleFixCount,
        invalidCoordCount: s.invalidCoordCount,
      };
    })(),
    segments: buildSegments(
      "CORR-SIM-02",
      "EB",
      CORR2_WP,
      [1, 0, 4, 1, 2, 0, 2, 0],
      [7.0, 7.0, 6.3, 6.8, 7.0, 7.0, 6.9, 7.0],
      [98.8, 100, 100, 98.5, 100, 100, 100, 100],
      ["low", "low", "elevated", "moderate", "moderate", "low", "elevated", "low"]
    ),
    events: CORR2_EVENTS,
  },
};

/** Rank the 8 corridor segments identically to `research/fuse_and_rank.py` tie-breaking. */
export function rankCorridorSegments(
  corridorId: CorridorId,
  methodId: EvaluationMethodId
): {
  ranked: RankedSegmentSummary[];
  selectedReferenceSites: number;
  corridorReferenceTotal: number;
  methodMeta: (typeof evidenceData.simulationComparison.methods)[number];
} {
  const corridor = SIMULATED_CORRIDORS[corridorId];
  const scoredSegments = corridor.segments.map((seg) => {
    const activeDefects = corridor.events.filter(
      (ev) => ev.segmentId === seg.segmentId && ev.implementationStatus === "active_class"
    );

    const retainedScores: number[] = [];
    for (const ev of activeDefects) {
      const input: EncounterInput = {
        cameraConfidence: ev.cameraConfidence,
        wheelPathCase: ev.wheelPathCase,
        vibStreamHealthy: ev.vibStreamHealthy,
        vibPeakG: ev.vibPeakG,
        vibSharpImpact: ev.vibSharpImpact,
        vibHumpLike: ev.vibHumpLike,
        timingWindowUsable: ev.timingWindowUsable,
        uncertaintyReason: ev.uncertaintyReason,
      };
      const decision = scoreEncounterRule(input, methodId);
      // Corroboration rule matching research/fuse_and_rank.py: repeated pass required unless single-pass/strict
      const corroborated = ev.passCount >= 2;
      if (decision.candidateRetained && corroborated) {
        retainedScores.push(decision.decisionScore);
      }
    }

    const totalScore = retainedScores.reduce((a, b) => a + b, 0);
    const meanScore = retainedScores.length > 0 ? totalScore / retainedScores.length : 0;

    return {
      ...seg,
      retainedSiteCount: retainedScores.length,
      meanRuleScore: Number(meanScore.toFixed(4)),
    };
  });

  // Frozen tie-break order: retainedSiteCount DESC, meanRuleScore DESC, segmentId ASC
  scoredSegments.sort((a, b) => {
    if (b.retainedSiteCount !== a.retainedSiteCount) return b.retainedSiteCount - a.retainedSiteCount;
    if (Math.abs(b.meanRuleScore - a.meanRuleScore) > 1e-6) return b.meanRuleScore - a.meanRuleScore;
    return a.segmentId.localeCompare(b.segmentId);
  });

  const ranked: RankedSegmentSummary[] = scoredSegments.map((seg, i) => {
    const selectedInBudget = i < 3;
    return {
      ...seg,
      rank: i + 1,
      selectedInBudget,
      reviewStatus: selectedInBudget
        ? "Selected (Top-3 Inspection Budget)"
        : seg.retainedSiteCount > 0
          ? "Deferred Candidate"
          : "No Retained Site",
    };
  });

  const selectedReferenceSites = ranked
    .filter((r) => r.selectedInBudget)
    .reduce((sum, r) => sum + r.referencePotholeSites, 0);

  const methodMeta =
    evidenceData.simulationComparison.methods.find((m) => m.id === methodId) ||
    evidenceData.simulationComparison.methods[2];

  return {
    ranked,
    selectedReferenceSites,
    corridorReferenceTotal: corridor.referenceSiteCount,
    methodMeta,
  };
}

/** Build structured payload containing ONLY the selected budget stretches and their events. */
export function buildSelectedCorridorExportPayload(
  corridorId: CorridorId,
  methodId: EvaluationMethodId
): SurveyExportPayload {
  const corridor = SIMULATED_CORRIDORS[corridorId];
  const { ranked, methodMeta } = rankCorridorSegments(corridorId, methodId);
  const selectedSegs = ranked.filter((r) => r.selectedInBudget);

  const segments: ExportSegmentRecord[] = selectedSegs.map((s) => ({
    segmentId: s.segmentId,
    corridorId: s.corridorId,
    direction: s.direction,
    rank: s.rank,
    selectedInBudget: s.selectedInBudget,
    lengthM: s.lengthM,
    widthM: s.sampleWidthM,
    widthBasis: s.widthBasis,
    coveragePct: s.coveragePct,
    passCount: s.passCount,
    referenceSiteCount: s.referencePotholeSites,
    detectedCandidateCount: s.retainedSiteCount,
    reviewStatus: s.reviewStatus,
    waypoints: s.waypoints,
  }));

  const features: ExportFeatureRecord[] = corridor.events.map((ev) => ({
    id: ev.id,
    segmentId: ev.segmentId,
    category: ev.category,
    featureType: ev.featureType,
    implementationStatus: ev.implementationStatus,
    lat: ev.lat,
    lon: ev.lon,
    wheelPathCase: ev.wheelPathCase,
    cameraScore: ev.cameraConfidence,
    peakAccelG: ev.vibPeakG,
    depthMm: null, // Explicitly unmeasured
    passCount: ev.passCount,
    reviewStatus: ev.reviewStatus,
    sourceProvenance: ev.sourceProvenance,
  }));

  return {
    title: `${corridor.title} — ${methodMeta.method}`,
    corridorId: corridor.id,
    methodId: methodMeta.id,
    methodLabel: methodMeta.method,
    provenanceLabel: corridor.provenanceLabel,
    generatedAtIso: "2026-12-28T00:00:00.000Z",
    sampleDate: corridor.sampleDate,
    units: {
      length: "m",
      width: "m",
      acceleration: "g (high-pass peak)",
      depth: "mm (unmeasured / null)",
      coordinates: "WGS84 degrees (lon, lat)",
    },
    segments,
    features,
  };
}

/** Deterministic geometry scenario inputs for the interactive Bypass / Crossing / Missing Signal viewer. */
export const SIGNATURE_RULE_SCENARIOS: Array<{
  id: "bypass" | "crossing" | "missing_signal";
  labelEn: string;
  labelTa: string;
  yCenterM: number | null;
  defectWidthM: number | null;
  gpsReliable: boolean;
  pitchReliable: boolean;
  speedMps: number;
  vibStreamHealthy: boolean;
  vibPeakG: number | null;
  vibSharpImpact: boolean;
  vibHumpLike: boolean;
  uncertaintyReason: string;
  cameraConfidence: number;
  waveTraceG: number[];
}> = [
  {
    id: "bypass",
    labelEn: "Likely Bypass (0.70 cam · 0.12 g)",
    labelTa: "சக்கரம் தவிர்த்த பள்ளம் (Bypass)",
    yCenterM: 0.05,
    defectWidthM: 0.40,
    gpsReliable: true,
    pitchReliable: true,
    speedMps: 9.2,
    vibStreamHealthy: true,
    vibPeakG: 0.12,
    vibSharpImpact: false,
    vibHumpLike: false,
    uncertaintyReason: "",
    cameraConfidence: 0.70,
    waveTraceG: makeWaveTrace("bypass"),
  },
  {
    id: "crossing",
    labelEn: "Likely Crossing (0.70 cam · 1.26 g)",
    labelTa: "சக்கரம் ஏறிய பள்ளம் (Crossing)",
    yCenterM: 1.02,
    defectWidthM: 0.48,
    gpsReliable: true,
    pitchReliable: true,
    speedMps: 9.2,
    vibStreamHealthy: true,
    vibPeakG: 1.26,
    vibSharpImpact: true,
    vibHumpLike: false,
    uncertaintyReason: "",
    cameraConfidence: 0.70,
    waveTraceG: makeWaveTrace("crossing_hit"),
  },
  {
    id: "missing_signal",
    labelEn: "Missing / Uncertain Signal (0.70 cam · null g)",
    labelTa: "சமிக்ஞை இழப்பு (Missing Signal)",
    yCenterM: null,
    defectWidthM: null,
    gpsReliable: false,
    pitchReliable: false,
    speedMps: 9.2,
    vibStreamHealthy: false,
    vibPeakG: null,
    vibSharpImpact: false,
    vibHumpLike: false,
    uncertaintyReason: "vibration_gap_or_uncertain_gps_pitch",
    cameraConfidence: 0.70,
    waveTraceG: [],
  },
];

export const BENCHMARK_NUMBERS = evidenceData;
export type { VehicleGeometryProfile };

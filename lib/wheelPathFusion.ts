/**
 * TypeScript reference implementation of the InfraSense three-case wheel-path
 * geometry and encounter scoring rules, matching `research/geometry.py` and
 * `research/fuse_and_rank.py` within floating-point tolerance.
 */

export type WheelPathCase =
  | "LIKELY_CROSSING"
  | "LIKELY_BYPASS"
  | "UNCERTAIN_PATH_OR_TELEMETRY";

export type VehicleGeometryProfile = "two_track_corridor" | "single_path_two_wheeler_illustrative";

export interface FusionConfig {
  wheelOverlapThreshold: number;
  decisionThreshold: number;
  impactThresholdG: number;
  crossingVibBonus: number;
  crossingAbsentVibPenalty: number;
  conventionalAbsentVibPenalty: number;
  bypassAbsentVibPenalty: number;
}

export const DEFAULT_FUSION_CONFIG: FusionConfig = {
  wheelOverlapThreshold: 0.35,
  decisionThreshold: 0.5,
  impactThresholdG: 0.45,
  crossingVibBonus: 0.22,
  crossingAbsentVibPenalty: 0.3,
  conventionalAbsentVibPenalty: 0.3,
  bypassAbsentVibPenalty: 0.0,
};

export interface WheelSwathResult {
  caseLabel: WheelPathCase;
  overlapFraction: number;
  leftOverlapFraction: number;
  rightOverlapFraction: number;
  leftWheelRangeM: [number, number];
  rightWheelRangeM: [number, number] | null;
  defectSpanM: [number, number];
  profileUsed: VehicleGeometryProfile;
  geometryNote: string;
}

function intervalOverlapFraction(
  aStart: number,
  aEnd: number,
  bStart: number,
  bEnd: number
): number {
  const inter = Math.max(0, Math.min(aEnd, bEnd) - Math.max(aStart, bStart));
  const denom = Math.max(1e-6, Math.min(aEnd - aStart, bEnd - bStart));
  return inter / denom;
}

/**
 * Compute wheel-swath overlap on the road plane.
 * Supports calibrated two-track profile (`2.05 m` track, `0.28 m + 0.14 m` half-swath)
 * and explicitly illustrative single-track two-wheeler path (`0.16 m + 0.12 m` half-swath).
 */
export function evaluateWheelSwath(params: {
  yCenterM: number | null;
  defectWidthM: number | null;
  gpsReliable: boolean;
  pitchReliable: boolean;
  speedMps: number | null;
  profile?: VehicleGeometryProfile;
  wheelOverlapThreshold?: number;
}): WheelSwathResult {
  const profile = params.profile ?? "two_track_corridor";
  const threshold = params.wheelOverlapThreshold ?? DEFAULT_FUSION_CONFIG.wheelOverlapThreshold;

  if (
    !params.gpsReliable ||
    !params.pitchReliable ||
    params.speedMps === null ||
    params.speedMps < 1.5 ||
    params.yCenterM === null ||
    params.defectWidthM === null
  ) {
    return {
      caseLabel: "UNCERTAIN_PATH_OR_TELEMETRY",
      overlapFraction: 0,
      leftOverlapFraction: 0,
      rightOverlapFraction: 0,
      leftWheelRangeM: [-1, -0.5],
      rightWheelRangeM: profile === "two_track_corridor" ? [0.5, 1] : null,
      defectSpanM: [0, 0],
      profileUsed: profile,
      geometryNote: "Stale GPS, slow speed (<1.5 m/s), or degraded camera pitch disables wheel-path projection.",
    };
  }

  const dHalf = Math.max(0.15, params.defectWidthM) / 2;
  const dLeft = params.yCenterM - dHalf;
  const dRight = params.yCenterM + dHalf;

  if (profile === "single_path_two_wheeler_illustrative") {
    const singleHalfSwath = 0.28; // Illustrative calibrated single-track rider tire path ± margin
    const ov = intervalOverlapFraction(dLeft, dRight, -singleHalfSwath, singleHalfSwath);
    const caseLabel: WheelPathCase = ov >= threshold ? "LIKELY_CROSSING" : "LIKELY_BYPASS";
    return {
      caseLabel,
      overlapFraction: Number(ov.toFixed(4)),
      leftOverlapFraction: Number(ov.toFixed(4)),
      rightOverlapFraction: 0,
      leftWheelRangeM: [-singleHalfSwath, singleHalfSwath],
      rightWheelRangeM: null,
      defectSpanM: [Number(dLeft.toFixed(3)), Number(dRight.toFixed(3))],
      profileUsed: profile,
      geometryNote: "Illustrative single-track rider swath centered on handlebar mount axis.",
    };
  }

  const halfTrack = 2.05 / 2; // 1.025 m
  const halfSwath = 0.28 / 2 + 0.14; // 0.28 m around each tire center
  const leftRange: [number, number] = [-halfTrack - halfSwath, -halfTrack + halfSwath];
  const rightRange: [number, number] = [halfTrack - halfSwath, halfTrack + halfSwath];

  const ovL = intervalOverlapFraction(dLeft, dRight, leftRange[0], leftRange[1]);
  const ovR = intervalOverlapFraction(dLeft, dRight, rightRange[0], rightRange[1]);
  const overlap = Math.max(ovL, ovR);

  return {
    caseLabel: overlap >= threshold ? "LIKELY_CROSSING" : "LIKELY_BYPASS",
    overlapFraction: Number(overlap.toFixed(4)),
    leftOverlapFraction: Number(ovL.toFixed(4)),
    rightOverlapFraction: Number(ovR.toFixed(4)),
    leftWheelRangeM: leftRange,
    rightWheelRangeM: rightRange,
    defectSpanM: [Number(dLeft.toFixed(3)), Number(dRight.toFixed(3))],
    profileUsed: profile,
    geometryNote: "Calibrated two-track corridor swath (2.05 m track width; 0.28 m tire + 0.14 m lateral margin).",
  };
}

export type EvaluationMethodId =
  | "A_repeated_camera"
  | "C_fusion_no_wheel_path"
  | "D_fusion_wheel_path";

export interface EncounterInput {
  cameraConfidence: number;
  wheelPathCase: WheelPathCase;
  vibStreamHealthy: boolean;
  vibPeakG: number | null;
  vibSharpImpact: boolean;
  vibHumpLike: boolean;
  timingWindowUsable?: boolean;
  uncertaintyReason?: string;
}

export interface EncounterDecision {
  method: EvaluationMethodId;
  candidateRetained: boolean;
  issuedAlert: boolean;
  fallbackUsed: boolean;
  decisionScore: number;
  decisionNote: string;
}

/**
 * Score a single road encounter under Repeated Vision (A), Conventional Fusion (C),
 * or Wheel-Aware Fusion (D), preserving strict C-vs-D parity when motion telemetry
 * or wheel geometry is unusable.
 */
export function scoreEncounterRule(
  input: EncounterInput,
  method: EvaluationMethodId,
  cfg: FusionConfig = DEFAULT_FUSION_CONFIG
): EncounterDecision {
  const cam = input.cameraConfidence;
  const thresh = cfg.decisionThreshold;
  const timingUsable = input.timingWindowUsable ?? true;

  if (method === "A_repeated_camera") {
    const retained = cam >= thresh;
    return {
      method,
      candidateRetained: retained,
      issuedAlert: retained,
      fallbackUsed: false,
      decisionScore: Number(cam.toFixed(4)),
      decisionNote: "camera_only",
    };
  }

  // Case 3 identical handling across C and D
  if (
    !input.vibStreamHealthy ||
    !timingUsable ||
    input.wheelPathCase === "UNCERTAIN_PATH_OR_TELEMETRY"
  ) {
    const retained = cam >= thresh;
    return {
      method,
      candidateRetained: retained,
      issuedAlert: false,
      fallbackUsed: true,
      decisionScore: Number(cam.toFixed(4)),
      decisionNote: `fallback_preserved(${input.uncertaintyReason || "uncertain_geometry_or_telemetry"})`,
    };
  }

  if (input.vibHumpLike) {
    const score = Math.max(0, cam - cfg.crossingAbsentVibPenalty);
    return {
      method,
      candidateRetained: score >= thresh,
      issuedAlert: false,
      fallbackUsed: false,
      decisionScore: Number(score.toFixed(4)),
      decisionNote: "hump_waveform_penalty",
    };
  }

  if (method === "C_fusion_no_wheel_path") {
    if (input.vibSharpImpact) {
      const score = Math.min(1.0, cam + cfg.crossingVibBonus);
      const retained = score >= thresh;
      return {
        method,
        candidateRetained: retained,
        issuedAlert: retained,
        fallbackUsed: false,
        decisionScore: Number(score.toFixed(4)),
        decisionNote: "c_vib_supported",
      };
    }
    const score = Math.max(0, cam - cfg.conventionalAbsentVibPenalty);
    const retained = score >= thresh;
    return {
      method,
      candidateRetained: retained,
      issuedAlert: retained,
      fallbackUsed: false,
      decisionScore: Number(score.toFixed(4)),
      decisionNote: "c_uniform_no_vib_penalty",
    };
  }

  // Method D: Wheel-aware fusion
  if (input.wheelPathCase === "LIKELY_CROSSING") {
    if (input.vibSharpImpact) {
      const score = Math.min(1.0, cam + cfg.crossingVibBonus);
      const retained = score >= thresh;
      return {
        method,
        candidateRetained: retained,
        issuedAlert: retained,
        fallbackUsed: false,
        decisionScore: Number(score.toFixed(4)),
        decisionNote: "d_case1_crossing_vib_supported",
      };
    }
    const score = Math.max(0, cam - cfg.crossingAbsentVibPenalty);
    return {
      method,
      candidateRetained: score >= thresh,
      issuedAlert: false,
      fallbackUsed: false,
      decisionScore: Number(score.toFixed(4)),
      decisionNote: "d_case1_crossing_absent_vib_penalty",
    };
  }

  // Case 2: LIKELY_BYPASS -> 0 penalty, retained candidate for repeat pass, no immediate alert
  const score = Math.max(0, cam - cfg.bypassAbsentVibPenalty);
  return {
    method,
    candidateRetained: score >= thresh,
    issuedAlert: false,
    fallbackUsed: false,
    decisionScore: Number(score.toFixed(4)),
    decisionNote: "d_case2_bypass_candidate_awaiting_repeat",
  };
}

/** Haversine distance in meters along WGS84 sphere approximation. */
export function haversineMeters(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371000;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const p1 = toRad(lat1);
  const p2 = toRad(lat2);
  const dp = toRad(lat2 - lat1);
  const dl = toRad(lon2 - lon1);
  const a = Math.sin(dp / 2) ** 2 + Math.cos(p1) * Math.cos(p2) * Math.sin(dl / 2) ** 2;
  return 2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

/** Compute ordered alignment distance (m) and quality stats from GPS points. */
export function computeAlignmentLengthMeters(
  points: Array<{ lat: number; lon: number; fixAgeS?: number; hdop?: number }>
): {
  totalLengthM: number;
  pointCount: number;
  validPointCount: number;
  staleFixCount: number;
  invalidCoordCount: number;
} {
  const validPoints: Array<{ lat: number; lon: number }> = [];
  let staleFixCount = 0;
  let invalidCoordCount = 0;

  for (const pt of points) {
    const validCoord =
      Number.isFinite(pt.lat) &&
      Number.isFinite(pt.lon) &&
      Math.abs(pt.lat) <= 90 &&
      Math.abs(pt.lon) <= 180 &&
      !(pt.lat === 0 && pt.lon === 0);
    if (!validCoord) {
      invalidCoordCount++;
      continue;
    }
    if (pt.fixAgeS !== undefined && pt.fixAgeS > 2.0) {
      staleFixCount++;
      continue;
    }
    validPoints.push({ lat: pt.lat, lon: pt.lon });
  }

  let totalLengthM = 0;
  for (let i = 1; i < validPoints.length; i++) {
    totalLengthM += haversineMeters(
      validPoints[i - 1].lat,
      validPoints[i - 1].lon,
      validPoints[i].lat,
      validPoints[i].lon
    );
  }

  return {
    totalLengthM: Math.round(totalLengthM * 10) / 10,
    pointCount: points.length,
    validPointCount: validPoints.length,
    staleFixCount,
    invalidCoordCount,
  };
}

"use client";

import { evaluateWheelSwath, scoreEncounterRule, type VehicleGeometryProfile } from "@/lib/wheelPathFusion";
import { SIGNATURE_RULE_SCENARIOS } from "@/lib/surveyCorridors";

interface Props {
  scenarioId: "bypass" | "crossing" | "missing_signal";
  profile: VehicleGeometryProfile;
  lang: "en" | "ta";
}

export default function WheelPathDiagramSvg({ scenarioId, profile, lang }: Props) {
  const sc = SIGNATURE_RULE_SCENARIOS.find((s) => s.id === scenarioId) ?? SIGNATURE_RULE_SCENARIOS[0];

  const swath = evaluateWheelSwath({
    yCenterM: sc.yCenterM,
    defectWidthM: sc.defectWidthM,
    gpsReliable: sc.gpsReliable,
    pitchReliable: sc.pitchReliable,
    speedMps: sc.speedMps,
    profile,
  });

  const effectiveCase = !sc.vibStreamHealthy ? "UNCERTAIN_PATH_OR_TELEMETRY" : swath.caseLabel;
  const conventional = scoreEncounterRule(
    {
      cameraConfidence: sc.cameraConfidence,
      wheelPathCase: effectiveCase,
      vibStreamHealthy: sc.vibStreamHealthy,
      vibPeakG: sc.vibPeakG,
      vibSharpImpact: sc.vibSharpImpact,
      vibHumpLike: sc.vibHumpLike,
      timingWindowUsable: sc.vibStreamHealthy,
      uncertaintyReason: sc.uncertaintyReason,
    },
    "C_fusion_no_wheel_path"
  );
  const wheelAware = scoreEncounterRule(
    {
      cameraConfidence: sc.cameraConfidence,
      wheelPathCase: effectiveCase,
      vibStreamHealthy: sc.vibStreamHealthy,
      vibPeakG: sc.vibPeakG,
      vibSharpImpact: sc.vibSharpImpact,
      vibHumpLike: sc.vibHumpLike,
      timingWindowUsable: sc.vibStreamHealthy,
      uncertaintyReason: sc.uncertaintyReason,
    },
    "D_fusion_wheel_path"
  );

  // Map lateral [-2.0m .. +2.0m] to SVG x [40 .. 260] (center = 150, scale = 55 px/m)
  const toX = (m: number) => 150 + m * 55;
  const leftStart = toX(swath.leftWheelRangeM[0]);
  const leftWidth = toX(swath.leftWheelRangeM[1]) - leftStart;
  const rightStart = swath.rightWheelRangeM ? toX(swath.rightWheelRangeM[0]) : 0;
  const rightWidth = swath.rightWheelRangeM ? toX(swath.rightWheelRangeM[1]) - rightStart : 0;

  const defectCenterX = sc.yCenterM !== null ? toX(sc.yCenterM) : 150;
  const defectWidthPx = sc.defectWidthM !== null ? Math.max(14, sc.defectWidthM * 55) : 22;

  const badgeText =
    effectiveCase === "LIKELY_BYPASS"
      ? lang === "ta"
        ? "சக்கரம் தவிர்த்தல் (BYPASS)"
        : "CASE 2: LIKELY BYPASS"
      : effectiveCase === "LIKELY_CROSSING"
        ? lang === "ta"
          ? "சக்கரம் ஏறியது (CROSSING)"
          : "CASE 1: LIKELY CROSSING"
        : lang === "ta"
          ? "சமிக்ஞை இழப்பு (FALLBACK)"
          : "CASE 3: MISSING / UNCERTAIN";

  // Build waveform path
  const wavePoints =
    sc.waveTraceG.length > 0
      ? sc.waveTraceG
          .map((g, idx) => {
            const x = 35 + (idx / (sc.waveTraceG.length - 1)) * 250;
            const y = 132 - Math.min(1.5, Math.max(0, g)) * 68;
            return `${idx === 0 ? "M" : "L"}${x.toFixed(1)} ${y.toFixed(1)}`;
          })
          .join(" ")
      : null;

  const threshY = 132 - 0.45 * 68; // ~101.4 px

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Left SVG: Projected Wheel Path Plan View */}
        <div className="rounded-xl border border-border bg-background p-3.5">
          <div className="flex items-center justify-between text-[11px] font-mono mb-2">
            <span className="text-muted-foreground uppercase">
              {profile === "two_track_corridor"
                ? "Two-Track Projected Swath (2.05 m)"
                : "Single-Track 2-Wheeler [Illustrative]"}
            </span>
            <span
              className={`px-2 py-0.5 rounded font-semibold ${
                effectiveCase === "LIKELY_CROSSING"
                  ? "bg-danger/15 text-danger"
                  : effectiveCase === "LIKELY_BYPASS"
                    ? "bg-accent/15 text-accent"
                    : "bg-amber/15 text-amber"
              }`}
            >
              {badgeText}
            </span>
          </div>

          <svg
            viewBox="0 0 300 170"
            className="w-full h-44 rounded-lg border border-border/60 bg-background-3"
            role="img"
            aria-label={`Road plane wheel path diagram showing ${badgeText}`}
          >
            {/* Lane shoulders & pavement */}
            <rect x="28" y="8" width="244" height="154" rx="4" fill="currentColor" opacity="0.06" />
            <line x1="28" y1="8" x2="28" y2="162" stroke="#6b7a99" strokeWidth="1.5" />
            <line x1="272" y1="8" x2="272" y2="162" stroke="#6b7a99" strokeWidth="1.5" />
            {/* Center dashed line */}
            <line x1="150" y1="8" x2="150" y2="162" stroke="#6b7a99" strokeWidth="1" strokeDasharray="4 4" opacity="0.45" />

            {/* Camera FOV Cone */}
            <polygon points="150,152 65,24 235,24" fill="#14b8a6" opacity="0.07" />

            {/* Projected wheel swaths */}
            <rect
              x={leftStart}
              y="16"
              width={leftWidth}
              height="136"
              fill="#14b8a6"
              opacity={sc.gpsReliable ? 0.22 : 0.08}
              stroke="#14b8a6"
              strokeWidth="1"
              strokeDasharray={sc.gpsReliable ? undefined : "3 3"}
            />
            <text x={leftStart + leftWidth / 2} y="29" textAnchor="middle" fill="#14b8a6" fontSize="8" fontFamily="monospace">
              {profile === "two_track_corridor" ? "L-WHEEL" : "RIDER"}
            </text>

            {swath.rightWheelRangeM && (
              <>
                <rect
                  x={rightStart}
                  y="16"
                  width={rightWidth}
                  height="136"
                  fill="#14b8a6"
                  opacity={sc.gpsReliable ? 0.22 : 0.08}
                  stroke="#14b8a6"
                  strokeWidth="1"
                  strokeDasharray={sc.gpsReliable ? undefined : "3 3"}
                />
                <text x={rightStart + rightWidth / 2} y="29" textAnchor="middle" fill="#14b8a6" fontSize="8" fontFamily="monospace">
                  R-WHEEL
                </text>
              </>
            )}

            {/* Pothole marker */}
            <g transform={`translate(${defectCenterX}, 78)`}>
              <ellipse
                cx="0"
                cy="0"
                rx={defectWidthPx / 2}
                ry="11"
                fill={effectiveCase === "LIKELY_CROSSING" ? "#ef4444" : effectiveCase === "LIKELY_BYPASS" ? "#f59e0b" : "#9ca3af"}
                opacity="0.32"
                stroke={effectiveCase === "LIKELY_CROSSING" ? "#ef4444" : effectiveCase === "LIKELY_BYPASS" ? "#f59e0b" : "#9ca3af"}
                strokeWidth="2"
                strokeDasharray={sc.gpsReliable ? undefined : "3 2"}
              />
              <text x="0" y="23" textAnchor="middle" fill="currentColor" fontSize="8.5" fontFamily="monospace">
                {sc.yCenterM !== null
                  ? `y=${sc.yCenterM.toFixed(2)}m · ov=${swath.overlapFraction.toFixed(2)}`
                  : "y=? (pitch/GPS uncertain)"}
              </text>
            </g>

            {/* Mounted camera & vehicle glyph */}
            <rect x="137" y="146" width="26" height="12" rx="3" fill="#14b8a6" />
            <text x="150" y="167" textAnchor="middle" fill="#6b7a99" fontSize="7.5" fontFamily="monospace">
              MOUNTED PHONE + OPTIONAL IMU
            </text>
          </svg>
        </div>

        {/* Right SVG: Aligned Vibration Trace */}
        <div className="rounded-xl border border-border bg-background p-3.5">
          <div className="flex items-center justify-between text-[11px] font-mono mb-2">
            <span className="text-muted-foreground uppercase">Aligned Vertical Accel Window</span>
            <span className="font-semibold text-foreground tabular-nums">
              Peak: {sc.vibPeakG !== null ? `${sc.vibPeakG.toFixed(2)} g` : "null (Stream Gap)"}
            </span>
          </div>

          <svg
            viewBox="0 0 300 170"
            className="w-full h-44 rounded-lg border border-border/60 bg-background-3"
            role="img"
            aria-label={`Vibration waveform with provisional 0.45 g threshold and ${sc.vibPeakG ?? "missing"} g peak`}
          >
            {/* Axes */}
            <line x1="35" y1="20" x2="35" y2="132" stroke="#6b7a99" strokeWidth="1" />
            <line x1="35" y1="132" x2="285" y2="132" stroke="#6b7a99" strokeWidth="1" />
            <text x="30" y="135" textAnchor="end" fill="#6b7a99" fontSize="8" fontFamily="monospace">0g</text>
            <text x="30" y="32" textAnchor="end" fill="#6b7a99" fontSize="8" fontFamily="monospace">1.5g</text>

            {/* Expected axle crossing window [indices 7..13] */}
            <rect x="122" y="20" width="75" height="112" fill="#14b8a6" opacity="0.1" />
            <text x="160" y="16" textAnchor="middle" fill="#14b8a6" fontSize="7.5" fontFamily="monospace">
              EXPECTED AXLE WINDOW
            </text>

            {/* Provisional 0.45 g threshold */}
            <line x1="35" y1={threshY} x2="285" y2={threshY} stroke="#f59e0b" strokeWidth="1.2" strokeDasharray="4 3" />
            <text x="282" y={threshY - 4} textAnchor="end" fill="#f59e0b" fontSize="8" fontFamily="monospace">
              0.45 g threshold
            </text>

            {wavePoints ? (
              <path
                d={wavePoints}
                fill="none"
                stroke={sc.vibSharpImpact ? "#ef4444" : "#14b8a6"}
                strokeWidth="2.2"
                strokeLinejoin="round"
              />
            ) : (
              <g>
                <rect x="52" y="54" width="216" height="44" rx="6" fill="#f59e0b" opacity="0.12" stroke="#f59e0b" strokeDasharray="4 3" />
                <text x="160" y="74" textAnchor="middle" fill="#f59e0b" fontSize="9.5" fontFamily="monospace" fontWeight="bold">
                  NO TELEMETRY (NOT 0.0 g)
                </text>
                <text x="160" y="88" textAnchor="middle" fill="#6b7a99" fontSize="8" fontFamily="monospace">
                  Both fusion methods apply parity fallback
                </text>
              </g>
            )}

            <text x="35" y="150" fill="#6b7a99" fontSize="8" fontFamily="monospace">-1.0 s</text>
            <text x="160" y="150" textAnchor="middle" fill="#6b7a99" fontSize="8" fontFamily="monospace">0.0 s (Axle Est.)</text>
            <text x="285" y="150" textAnchor="end" fill="#6b7a99" fontSize="8" fontFamily="monospace">+1.0 s</text>
          </svg>
        </div>
      </div>

      {/* Deterministic Rule Score Output Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
        <div className="rounded-xl border border-border bg-background-3 p-3.5 space-y-1">
          <div className="flex items-center justify-between">
            <span className="font-semibold text-foreground">Conventional Fusion (Method C)</span>
            <span
              className={`font-mono font-bold tabular-nums px-2 py-0.5 rounded ${
                conventional.candidateRetained ? "bg-accent/15 text-accent" : "bg-danger/15 text-danger"
              }`}
            >
              Score {conventional.decisionScore.toFixed(2)} · {conventional.candidateRetained ? "RETAINED" : "DROPPED"}
            </span>
          </div>
          <p className="text-muted-foreground font-mono">
            rule={conventional.decisionNote} · immediate_alert={String(conventional.issuedAlert)}
          </p>
        </div>

        <div className="rounded-xl border border-accent/40 bg-accent/10 p-3.5 space-y-1">
          <div className="flex items-center justify-between">
            <span className="font-semibold text-foreground">Wheel-Aware Fusion (Method D)</span>
            <span
              className={`font-mono font-bold tabular-nums px-2 py-0.5 rounded ${
                wheelAware.candidateRetained ? "bg-accent/20 text-accent" : "bg-danger/15 text-danger"
              }`}
            >
              Score {wheelAware.decisionScore.toFixed(2)} ·{" "}
              {wheelAware.candidateRetained ? "RETAINED (REVIEW)" : "DROPPED"}
            </span>
          </div>
          <p className="text-muted-foreground font-mono">
            rule={wheelAware.decisionNote} · immediate_alert={String(wheelAware.issuedAlert)}
          </p>
        </div>
      </div>
    </div>
  );
}

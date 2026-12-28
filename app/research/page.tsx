import type { Metadata } from "next";
import Link from "next/link";
import evidence from "@/data/research-evidence.json";
import { ArrowRight, AlertTriangle, CheckCircle2, Clock, FileText } from "lucide-react";

export const metadata: Metadata = {
  title: "Research & Benchmarks | InfraSense AI",
  description:
    "Audited camera checkpoints, accelerometer trigger checks, three-inspection corridor simulation, and paired road trial protocol.",
};

export default function ResearchPage() {
  const { cameraEvaluation, motionEvaluation, simulationComparison, fieldTrialStatus, archivalRecord } = evidence;

  return (
    <div className="min-h-screen pt-24 pb-20 bg-background text-foreground">
      <div className="mx-auto max-w-7xl px-4 md:px-8 space-y-14">
        {/* Header */}
        <header className="max-w-4xl space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            <span className="telemetry-badge">SINGLE VERSIONED SOURCE · data/research-evidence.json</span>
            <span className="status-pill status-pill-prototype">PUBLIC BENCHMARKS &amp; SIMULATION SEPARATED</span>
            <a
              href={archivalRecord.doiUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="text-[11px] font-mono px-2.5 py-1 rounded-full border border-accent/35 bg-accent/10 text-accent hover:bg-accent/20 transition-colors"
            >
              Zenodo DOI: {archivalRecord.doi} (Reserved)
            </a>
          </div>
          <h1 className="text-3xl sm:text-4xl md:text-5xl font-bold tracking-tight leading-tight">
            {evidence.headline}
          </h1>
          <p className="text-base sm:text-lg text-muted-foreground leading-relaxed">
            {evidence.summaryStatement}
          </p>
          <div className="flex flex-wrap gap-3 pt-2">
            <Link
              href="/demo"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-accent text-accent-foreground text-sm font-semibold hover:bg-accent/90 transition-colors focus-visible:outline-2 focus-visible:outline-foreground"
            >
              Open Interactive Survey (/demo)
              <ArrowRight className="w-4 h-4" />
            </Link>
            <a
              href="https://github.com/SaqibAhmadBhat/infrasenseai/blob/main/docs/METHODOLOGY.md"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-border bg-background-2 text-sm font-medium text-foreground-dim hover:border-border-bright hover:text-foreground transition-colors"
            >
              <FileText className="w-4 h-4 text-accent" />
              Methodology &amp; Protocol
            </a>
          </div>
        </header>

        {/* Provenance Legend */}
        <section aria-label="Evidence classification" className="grid grid-cols-1 md:grid-cols-4 gap-4">
          {[
            {
              tag: "Public benchmark (Images)",
              title: "1,299 Test Images / 500 Boxes",
              desc: "4 external ONNX checkpoints across Chitholian & RDD_2022India.",
              tone: "border-accent/35 bg-accent/5",
            },
            {
              tag: "Public benchmark (Motion)",
              title: "RoadSens-4M v3 (96 Sessions)",
              desc: "Separate smartphone accelerometer stream; not paired with image splits.",
              tone: "border-border bg-background-2",
            },
            {
              tag: "Simulated corridor",
              title: "Three-Inspection Simulation",
              desc: "16/20 vs 13/20 sites across two 800 m synthetic corridors.",
              tone: "border-amber/35 bg-amber/5",
            },
            {
              tag: "Pending field validation",
              title: "0 Paired Corridors Completed",
              desc: "Calibrated pilot + 2 unseen 3-pass corridors required before field claims.",
              tone: "border-border border-dashed bg-background-3/60",
            },
          ].map((c) => (
            <div key={c.title} className={`rounded-xl border p-4 ${c.tone}`}>
              <div className="text-[10px] font-mono uppercase tracking-wider text-accent mb-1">{c.tag}</div>
              <div className="font-semibold text-sm text-foreground">{c.title}</div>
              <div className="text-xs text-muted-foreground mt-1 leading-relaxed">{c.desc}</div>
            </div>
          ))}
        </section>

        {/* Section 1: Camera Evaluation */}
        <section className="rounded-2xl border border-border bg-background-2 p-6 md:p-8 space-y-6">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-border pb-4">
            <div>
              <span className="section-label block mb-2">01 · {cameraEvaluation.provenanceLabel}</span>
              <h2 className="text-2xl font-bold tracking-tight">
                Visual Checkpoint Evaluation Across Unpaired Test Splits
              </h2>
            </div>
            <div className="text-xs font-mono text-muted-foreground">
              Hits: conf ≥ {cameraEvaluation.confidenceThreshold.toFixed(2)} &amp; IoU ≥{" "}
              {cameraEvaluation.iouThreshold.toFixed(2)}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {cameraEvaluation.splits.map((sp) => (
              <div key={sp.id} className="rounded-xl border border-border bg-background-3 p-4">
                <div className="flex items-center justify-between mb-1">
                  <span className="font-mono font-bold text-sm text-foreground">{sp.label}</span>
                  <span className="text-xs font-mono text-accent tabular-nums">
                    {sp.images.toLocaleString("en-US")} imgs · {sp.annotatedBoxes} boxes
                  </span>
                </div>
                <p className="text-xs text-muted-foreground leading-relaxed">{sp.note}</p>
              </div>
            ))}
          </div>

          {/* Visual Recall Chart SVG */}
          <div className="rounded-xl border border-border bg-background p-4">
            <div className="text-xs font-mono uppercase tracking-wider text-muted-foreground mb-3">
              Recall at conf ≥ 0.25, IoU ≥ 0.50 (Hits / Labelled Boxes)
            </div>
            <div className="space-y-3">
              {["RF-DETR Nano v4", "YOLOv8s vinothvikas", "YOLOv8s peterhdd", "YOLOv8n seanjudelyons"].map(
                (detName) => {
                  const ch = cameraEvaluation.results.find(
                    (r) => r.detector === detName && r.split === "Chitholian"
                  )!;
                  const ind = cameraEvaluation.results.find(
                    (r) => r.detector === detName && r.split === "RDD_2022India"
                  )!;
                  return (
                    <div key={detName} className="grid grid-cols-1 md:grid-cols-12 items-center gap-2 text-xs">
                      <div className="md:col-span-3 font-mono font-medium text-foreground">{detName}</div>
                      <div className="md:col-span-9 space-y-1">
                        <div className="flex items-center gap-2">
                          <span className="w-24 text-[11px] font-mono text-muted-foreground">Chitholian</span>
                          <div className="flex-1 h-2.5 bg-background-3 rounded overflow-hidden">
                            <div
                              className="h-full bg-accent rounded"
                              style={{ width: `${Math.max(ch.recallPct, 0.5)}%` }}
                            />
                          </div>
                          <span className="w-28 text-right font-mono tabular-nums text-foreground">
                            {ch.recallPct.toFixed(2)}% ({ch.hits}/{ch.labels})
                          </span>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="w-24 text-[11px] font-mono text-muted-foreground">RDD_2022India</span>
                          <div className="flex-1 h-2.5 bg-background-3 rounded overflow-hidden">
                            <div
                              className="h-full bg-amber rounded"
                              style={{ width: `${ind.recallPct > 0 ? ind.recallPct : 0}%` }}
                            />
                          </div>
                          <span className="w-28 text-right font-mono tabular-nums text-foreground-dim">
                            {ind.recallPct === 0 ? "0%" : `${ind.recallPct.toFixed(2)}%`} ({ind.hits}/{ind.labels})
                          </span>
                        </div>
                      </div>
                    </div>
                  );
                }
              )}
            </div>
          </div>

          <div className="overflow-x-auto rounded-xl border border-border">
            <table className="w-full text-left text-xs sm:text-sm border-collapse">
              <thead>
                <tr className="bg-background-3 text-[11px] font-mono uppercase tracking-wider text-muted-foreground border-b border-border">
                  <th className="p-3">Split</th>
                  <th className="p-3">Detector</th>
                  <th className="p-3 text-right">Hits / Labels</th>
                  <th className="p-3 text-right">Precision</th>
                  <th className="p-3 text-right">Recall</th>
                  <th className="p-3 text-right">AP50</th>
                  <th className="p-3 text-right">AP50-95</th>
                  <th className="p-3 text-right">Median CPU (ms)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border font-mono tabular-nums">
                {cameraEvaluation.results.map((r) => (
                  <tr key={`${r.split}-${r.detector}`} className="hover:bg-background-3/50">
                    <td className="p-3 text-foreground-dim">{r.split}</td>
                    <td className="p-3 font-sans font-medium text-foreground">
                      {r.detector}
                      {r.overlapCaveat && (
                        <span
                          title={r.overlapCaveat}
                          className="ml-2 inline-block text-[10px] font-mono px-1.5 py-0.5 rounded bg-amber/15 text-amber border border-amber/30"
                        >
                          Overlap Caveat
                        </span>
                      )}
                    </td>
                    <td className="p-3 text-right">
                      {r.hits}/{r.labels}
                    </td>
                    <td className="p-3 text-right">
                      {r.precisionPct === 0 ? "0%" : `${r.precisionPct.toFixed(2)}%`}
                    </td>
                    <td className="p-3 text-right">
                      {r.recallPct === 0 ? "0%" : `${r.recallPct.toFixed(2)}%`}
                    </td>
                    <td className="p-3 text-right">{r.ap50Display}%</td>
                    <td className="p-3 text-right">{r.ap5095Display}%</td>
                    <td className="p-3 text-right">{r.medianMs.toFixed(2)} ms</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="rounded-xl border border-amber/30 bg-amber/5 p-4 text-xs text-foreground-dim space-y-1.5 leading-relaxed">
            <p className="font-semibold text-amber flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              Interpretation &amp; Timing Scope
            </p>
            <p>{cameraEvaluation.latencyPlatform}</p>
            <p>{cameraEvaluation.interpretationNote}</p>
          </div>
        </section>

        {/* Section 2: Motion Evaluation */}
        <section className="rounded-2xl border border-border bg-background-2 p-6 md:p-8 space-y-6">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-border pb-4">
            <div>
              <span className="section-label block mb-2">02 · {motionEvaluation.provenanceLabel}</span>
              <h2 className="text-2xl font-bold tracking-tight">
                Fixed-Threshold Vibration Check on RoadSens-4M v3
              </h2>
            </div>
            <div className="text-xs font-mono text-muted-foreground">
              {motionEvaluation.calibrationSessions} cal / {motionEvaluation.heldOutSessions} held-out sessions ·
              ~{motionEvaluation.thresholdMs2} m/s² threshold
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="rounded-xl border border-border bg-background-3 p-4">
              <div className="text-xs text-muted-foreground">Marked Press Windows</div>
              <div className="text-2xl font-bold font-mono tabular-nums text-foreground mt-1">
                {motionEvaluation.markedTriggered}/{motionEvaluation.markedWindows} ({motionEvaluation.markedRatePct}%)
              </div>
            </div>
            <div className="rounded-xl border border-border bg-background-3 p-4">
              <div className="text-xs text-muted-foreground">Unmarked Windows</div>
              <div className="text-2xl font-bold font-mono tabular-nums text-foreground mt-1">
                {motionEvaluation.unmarkedTriggered}/{motionEvaluation.unmarkedWindows.toLocaleString("en-US")} (
                {motionEvaluation.unmarkedRatePct}%)
              </div>
            </div>
            <div className="rounded-xl border border-border bg-background-3 p-4">
              <div className="text-xs text-muted-foreground">
                Difference ({motionEvaluation.bootstrapResamples.toLocaleString("en-US")} session bootstraps)
              </div>
              <div className="text-2xl font-bold font-mono tabular-nums text-amber mt-1">
                +{motionEvaluation.differencePercentagePoints.toFixed(2)} pp
              </div>
              <div className="text-xs font-mono text-muted-foreground mt-1">
                95% CI: {motionEvaluation.ci95LowPp} to +{motionEvaluation.ci95HighPp} pp (spans 0)
              </div>
            </div>
          </div>

          {/* Bootstrap interval plot SVG */}
          <div className="rounded-xl border border-border bg-background p-4">
            <svg viewBox="0 0 600 72" className="w-full max-w-2xl h-16" role="img" aria-label="Bootstrap confidence interval spanning zero from -5.72 to +5.93 percentage points">
              <line x1="60" y1="32" x2="540" y2="32" stroke="#2d3a52" strokeWidth="2" />
              <line x1="300" y1="10" x2="300" y2="54" stroke="#ef4444" strokeWidth="1.5" strokeDasharray="3 3" />
              <text x="300" y="66" textAnchor="middle" fill="#6b7a99" fontSize="10" fontFamily="monospace">0.00 pp (No separation)</text>
              <text x="128" y="66" textAnchor="middle" fill="#6b7a99" fontSize="10" fontFamily="monospace">-5.72 pp</text>
              <text x="478" y="66" textAnchor="middle" fill="#6b7a99" fontSize="10" fontFamily="monospace">+5.93 pp</text>
              {/* CI bar: scaled +/-10 pp mapped to +/-300 px -> -5.72 = 300 - 171.6 = 128.4; +5.93 = 300 + 177.9 = 477.9; +0.42 = 312.6 */}
              <line x1="128" y1="32" x2="478" y2="32" stroke="#14b8a6" strokeWidth="4" />
              <line x1="128" y1="24" x2="128" y2="40" stroke="#14b8a6" strokeWidth="2.5" />
              <line x1="478" y1="24" x2="478" y2="40" stroke="#14b8a6" strokeWidth="2.5" />
              <circle cx="313" cy="32" r="5" fill="#14b8a6" stroke="#e8edf5" strokeWidth="1.5" />
            </svg>
          </div>

          <ul className="grid grid-cols-1 md:grid-cols-2 gap-2.5 text-xs text-muted-foreground">
            {motionEvaluation.limits.map((lim) => (
              <li key={lim} className="flex items-start gap-2">
                <Clock className="w-3.5 h-3.5 text-amber shrink-0 mt-0.5" />
                <span>{lim}</span>
              </li>
            ))}
          </ul>
        </section>

        {/* Section 3: Three-Inspection Simulation & Detour Limits */}
        <section className="rounded-2xl border border-border bg-background-2 p-6 md:p-8 space-y-6">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-border pb-4">
            <div>
              <span className="section-label block mb-2">03 · {simulationComparison.provenanceLabel}</span>
              <h2 className="text-2xl font-bold tracking-tight">
                Three-Inspection Budget Simulation Comparison
              </h2>
            </div>
            <div className="text-xs font-mono text-muted-foreground">
              {simulationComparison.budgetPerCorridor} × {simulationComparison.segmentLengthM} m segments per corridor
              · {simulationComparison.referenceSitesPerCorridor} ref sites/corridor
            </div>
          </div>

          <div className="overflow-x-auto rounded-xl border border-border">
            <table className="w-full text-left text-xs sm:text-sm border-collapse">
              <thead>
                <tr className="bg-background-3 text-[11px] font-mono uppercase tracking-wider text-muted-foreground border-b border-border">
                  <th className="p-3">Inspection Method</th>
                  <th className="p-3 text-right">Corridor 1</th>
                  <th className="p-3 text-right">Corridor 2</th>
                  <th className="p-3 text-right">Combined Yield</th>
                  <th className="p-3 text-right">True Immediate Alerts</th>
                  <th className="p-3 text-right">False Alerts</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border font-mono tabular-nums">
                {simulationComparison.methods.map((row) => (
                  <tr
                    key={row.id}
                    className={
                      row.id === "D_fusion_wheel_path" ? "bg-accent/10 text-foreground" : "hover:bg-background-3/50"
                    }
                  >
                    <td className="p-3 font-sans font-semibold text-foreground">{row.method}</td>
                    <td className="p-3 text-right">
                      {row.corridor1SitesOf10}/{simulationComparison.referenceSitesPerCorridor}
                    </td>
                    <td className="p-3 text-right">
                      {row.corridor2SitesOf10}/{simulationComparison.referenceSitesPerCorridor}
                    </td>
                    <td className="p-3 text-right font-bold text-accent">
                      {row.totalSitesOf20}/{simulationComparison.totalReferenceSites}
                    </td>
                    <td className="p-3 text-right">
                      {row.trueImmediateAlertsOf60}/{simulationComparison.immediateAlertEncountersTotal}
                    </td>
                    <td className="p-3 text-right">{row.falseImmediateAlerts}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 text-xs leading-relaxed">
            <div className="rounded-xl border border-border bg-background-3 p-4 space-y-2">
              <div className="font-mono text-[11px] uppercase tracking-wider text-accent">
                {simulationComparison.softwareRuleExample.provenanceLabel}
              </div>
              <p className="text-foreground-dim">
                Likely bypass: visual confidence{" "}
                <strong className="font-mono">{simulationComparison.softwareRuleExample.cameraScore.toFixed(2)}</strong>,
                acceleration peak{" "}
                <strong className="font-mono">{simulationComparison.softwareRuleExample.bypassPeakG.toFixed(2)} g</strong>{" "}
                below provisional{" "}
                <strong className="font-mono">
                  {simulationComparison.softwareRuleExample.impactThresholdG.toFixed(2)} g
                </strong>{" "}
                threshold. Conventional fusion applies{" "}
                <strong className="font-mono">
                  -{simulationComparison.softwareRuleExample.crossingAbsentImpactPenalty.toFixed(2)}
                </strong>{" "}
                (drops to <strong className="font-mono">{simulationComparison.softwareRuleExample.conventionalScoreOnBypass.toFixed(2)}</strong>).
                Wheel-aware fusion retains{" "}
                <strong className="font-mono">{simulationComparison.softwareRuleExample.wheelAwareScoreOnBypass.toFixed(2)}</strong>{" "}
                for repeat-pass review without emitting an immediate alert.
              </p>
            </div>
            <div className="rounded-xl border border-border bg-background-3 p-4 space-y-2">
              <div className="font-mono text-[11px] uppercase tracking-wider text-muted-foreground">
                Detour Simulation &amp; Scope Limits
              </div>
              <p className="text-foreground-dim">{simulationComparison.detourExample.note}</p>
              <p className="text-muted-foreground">{simulationComparison.clarifications[2]}</p>
            </div>
          </div>
        </section>

        {/* Section 4: Next Field Protocol */}
        <section className="rounded-2xl border border-border border-dashed bg-background-2/70 p-6 md:p-8 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <span className="section-label block mb-1">04 · {fieldTrialStatus.provenanceLabel}</span>
              <h2 className="text-xl font-bold tracking-tight">What a Paired Road Trial Must Establish</h2>
            </div>
            <span className="text-xs font-mono px-2.5 py-1 rounded border border-border bg-background-3">
              Paired corridors completed: {fieldTrialStatus.pairedRoadCorridorsCompleted}
            </span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm text-foreground-dim">
            {fieldTrialStatus.nextSteps.map((step) => (
              <div key={step} className="flex items-start gap-2.5 rounded-xl border border-border bg-background p-3.5">
                <CheckCircle2 className="w-4 h-4 text-accent shrink-0 mt-0.5" />
                <span>{step}</span>
              </div>
            ))}
          </div>
        </section>

        {/* Section 5: Research Preservation & Citation */}
        <section className="rounded-2xl border border-border bg-background-2 p-6 md:p-8 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <span className="section-label block mb-1">05 · Long-Term Archival Preservation</span>
              <h2 className="text-xl font-bold tracking-tight">Zenodo Archival Record &amp; Citation</h2>
            </div>
            <span className="text-[11px] font-mono px-2.5 py-1 rounded border border-accent/35 bg-accent/10 text-accent">
              {archivalRecord.status}
            </span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
            <div className="rounded-xl border border-border bg-background p-4 space-y-1">
              <div className="font-mono uppercase tracking-wider text-muted-foreground">Archival DOI</div>
              <a
                href={archivalRecord.doiUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="font-mono text-sm font-bold text-accent hover:underline break-all"
              >
                {archivalRecord.doi}
              </a>
              <div className="text-muted-foreground">{archivalRecord.repository} · {archivalRecord.license} · v{archivalRecord.version}</div>
            </div>
            <div className="rounded-xl border border-border bg-background p-4 space-y-1">
              <div className="font-mono uppercase tracking-wider text-muted-foreground">Creator &amp; ORCID</div>
              <div className="font-semibold text-foreground">Saqib Ahmad Bhat · Founder &amp; Lead Architect</div>
              <a
                href={`https://orcid.org/${archivalRecord.orcid}`}
                target="_blank"
                rel="noopener noreferrer"
                className="font-mono text-accent hover:underline block"
              >
                ORCID: {archivalRecord.orcid}
              </a>
            </div>
            <div className="rounded-xl border border-border bg-background p-4 space-y-1">
              <div className="font-mono uppercase tracking-wider text-muted-foreground">Citation File</div>
              <a
                href="https://github.com/SaqibAhmadBhat/infrasenseai/blob/main/CITATION.cff"
                target="_blank"
                rel="noopener noreferrer"
                className="font-mono text-accent hover:underline block"
              >
                CITATION.cff (GitHub main)
              </a>
              <div className="text-muted-foreground">{archivalRecord.title}</div>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}

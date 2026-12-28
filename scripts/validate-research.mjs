#!/usr/bin/env node
/**
 * Validates data/research-evidence.json, regenerates docs/RESULTS.md, and
 * optionally syncs or verifies the auto-generated benchmark tables inside README.md.
 *
 * Usage:
 *   node scripts/validate-research.mjs          # validate + update docs/RESULTS.md (+ README markers if present)
 *   node scripts/validate-research.mjs --check  # validate + fail if docs/RESULTS.md or README.md markers are stale
 */

import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

const ROOT = path.resolve(import.meta.dirname, "..");
const EVIDENCE_PATH = path.join(ROOT, "data", "research-evidence.json");
const RESULTS_DOC_PATH = path.join(ROOT, "docs", "RESULTS.md");
const README_PATH = path.join(ROOT, "README.md");

const CHECK_ONLY = process.argv.includes("--check");

const evidence = JSON.parse(fs.readFileSync(EVIDENCE_PATH, "utf8"));

// 1. Structural & arithmetic validation
assert.equal(evidence.cameraEvaluation.totalImages, 1299);
assert.equal(evidence.cameraEvaluation.totalAnnotatedBoxes, 500);
const splitSumImages = evidence.cameraEvaluation.splits.reduce((s, x) => s + x.images, 0);
const splitSumLabels = evidence.cameraEvaluation.splits.reduce((s, x) => s + x.annotatedBoxes, 0);
assert.equal(splitSumImages, evidence.cameraEvaluation.totalImages, "Camera split image total mismatch");
assert.equal(splitSumLabels, evidence.cameraEvaluation.totalAnnotatedBoxes, "Camera split label total mismatch");
assert.equal(evidence.cameraEvaluation.results.length, 8, "Expected 8 camera benchmark rows");

for (const row of evidence.cameraEvaluation.results) {
  assert.ok(row.labels > 0);
  const expectedRecall = Number(((row.hits / row.labels) * 100).toFixed(2));
  assert.equal(row.recallPct, expectedRecall, `Recall mismatch for ${row.split} / ${row.detector}`);
  assert.ok(typeof row.ap50Display === "string" && row.ap50Display.length > 0);
  assert.ok(typeof row.ap5095Display === "string" && row.ap5095Display.length > 0);
  assert.ok(row.medianMs > 0);
}

const m = evidence.motionEvaluation;
assert.equal(m.calibrationSessions, 70);
assert.equal(m.heldOutSessions, 26);
assert.equal(m.markedRatePct, Number(((m.markedTriggered / m.markedWindows) * 100).toFixed(2)));
assert.equal(m.unmarkedRatePct, Number(((m.unmarkedTriggered / m.unmarkedWindows) * 100).toFixed(2)));
assert.equal(m.differencePercentagePoints, Number((m.markedRatePct - m.unmarkedRatePct).toFixed(2)));
assert.ok(m.ci95LowPp < 0 && m.ci95HighPp > 0, "Bootstrap CI must span zero");

const s = evidence.simulationComparison;
assert.equal(s.methods.length, 3);
for (const method of s.methods) {
  assert.equal(method.corridor1SitesOf10 + method.corridor2SitesOf10, method.totalSitesOf20);
  assert.ok(method.totalSitesOf20 <= s.totalReferenceSites);
  assert.ok(method.trueImmediateAlertsOf60 <= s.immediateAlertEncountersTotal);
}
const rule = s.softwareRuleExample;
assert.equal(
  Number((rule.cameraScore - rule.crossingAbsentImpactPenalty).toFixed(2)),
  rule.conventionalScoreOnBypass
);
assert.equal(rule.wheelAwareScoreOnBypass, rule.cameraScore);

// 2. Render deterministic Markdown block shared by README.md and docs/RESULTS.md
export function renderSummaryMarkdown(ev) {
  const camRows = ev.cameraEvaluation.results
    .map(
      (r) =>
        `| ${r.split} | ${r.detector} | ${r.hits}/${r.labels} | ${r.precisionPct}% | ${r.recallPct}% | ${r.ap50Display}% | ${r.ap5095Display}% | ${r.medianMs.toFixed(2)} ms |${
          r.overlapCaveat ? " * |" : " |"
        }`
    )
    .join("\n");

  const simRows = ev.simulationComparison.methods
    .map(
      (row) =>
        `| ${row.method} | ${row.corridor1SitesOf10}/${ev.simulationComparison.referenceSitesPerCorridor} | ${row.corridor2SitesOf10}/${ev.simulationComparison.referenceSitesPerCorridor} | ${row.totalSitesOf20}/${ev.simulationComparison.totalReferenceSites} | ${row.trueImmediateAlertsOf60}/${ev.simulationComparison.immediateAlertEncountersTotal} | ${row.falseImmediateAlerts} |`
    )
    .join("\n");

  const mo = ev.motionEvaluation;
  const ex = ev.simulationComparison.softwareRuleExample;
  const det = ev.simulationComparison.detourExample;

  return `### Camera Checkpoints (\`Public benchmark — static image splits\`)

Evaluated on **${ev.cameraEvaluation.totalImages.toLocaleString("en-US")} public images** and **${ev.cameraEvaluation.totalAnnotatedBoxes} labelled pothole boxes** (Chitholian: \`133\` images / \`299\` boxes; RDD_2022India: \`1,166\` images / \`201\` D40 boxes with \`1,017\` images lacking a D40 label). Hits require confidence \`>= ${ev.cameraEvaluation.confidenceThreshold.toFixed(2)}\` and IoU \`>= ${ev.cameraEvaluation.iouThreshold.toFixed(2)}\`. Times are median **Apple M4 CPU** single-image ONNX inference latency only (not smartphone latency).

| Split | Detector | Hits / Labels | Precision | Recall | AP50 | AP50-95 | Median Inference | Note |
|---|---|---:|---:|---:|---:|---:|---:|:---:|
${camRows}

\\* *\`vinothvikas\` trained on RDD data including India (potential test overlap); \`peterhdd\` trained on public Roboflow crops. These scores describe the listed splits only and do not establish a single product accuracy number.*

### Motion Trigger Check (\`Public benchmark — RoadSens-4M v3, separate stream\`)

Across \`${mo.calibrationSessions}\` calibration and \`${mo.heldOutSessions}\` held-out sessions with threshold \`~${mo.thresholdMs2} m/s²\`, triggers occurred in **${mo.markedTriggered}/${mo.markedWindows} (${mo.markedRatePct.toFixed(2)}%)** button-press windows vs **${mo.unmarkedTriggered}/${mo.unmarkedWindows.toLocaleString("en-US")} (${mo.unmarkedRatePct.toFixed(2)}%)** unmarked windows (difference **+${mo.differencePercentagePoints.toFixed(2)} pp**, 95% interval **${mo.ci95LowPp} to +${mo.ci95HighPp} pp** across \`4,000\` session bootstrap resamples — spanning zero). These rates measure sensor trigger activity, not pothole recall, and come from a separate dataset than the camera splits.

### Three-Inspection Budget Simulation (\`Simulated corridor\`)

> **${ev.headline}**

Each method selected three \`${ev.simulationComparison.segmentLengthM} m\` segments per simulated corridor (\`${ev.simulationComparison.referenceSitesPerCorridor}\` reference sites each).

| Method | Corridor 1 | Corridor 2 | Combined Yield | True Immediate Alerts | False Immediate Alerts |
|---|---:|---:|---:|---:|---:|
${simRows}

- **Software bypass example (\`[${ex.provenanceLabel}]\`):** camera score \`${ex.cameraScore.toFixed(2)}\`, likely bypass vibration peak \`${ex.bypassPeakG.toFixed(2)} g\` below provisional \`${ex.impactThresholdG.toFixed(2)} g\` threshold -> conventional fusion penalizes \`-${ex.crossingAbsentImpactPenalty.toFixed(2)}\` to \`${ex.conventionalScoreOnBypass.toFixed(2)}\`, while wheel-aware fusion retains \`${ex.wheelAwareScoreOnBypass.toFixed(2)}\` for repeat-pass review without emitting an immediate alert (for likely crossings, sharp impact adds \`+${ex.crossingBonus.toFixed(2)}\`).
- **Interpretation limits:** wheel-aware fusion matched repeated vision on three-inspection yield (\`16/20\`) and avoided \`2\` false immediate alerts, but issued \`29\` fewer true immediate alerts (\`28/60\` vs \`57/60\`). Simulated detour routing added \`${det.extraDistanceM} m\` and avoided \`${det.referenceSitesAvoided}\` reference sites. Paired local road trials remain \`${ev.fieldTrialStatus.pairedRoadCorridorsCompleted}\`.`;
}

const summaryBlock = renderSummaryMarkdown(evidence);
assert.equal(evidence.archivalRecord.doi, "10.5281/zenodo.25728255", "Missing Zenodo archival DOI");

const fullResultsDoc = `# InfraSense AI — Verified Research & Simulation Results

> **Generated from \`data/research-evidence.json\`** via \`node scripts/validate-research.mjs\`. Do not edit numbers manually.

**Evidence boundaries:** InfraSense AI separates external static-image camera benchmarks, external smartphone accelerometer trigger analysis, synthetic corridor simulation results, and pending paired road trials. None of the public or simulated numbers are claimed as measured field performance.

${summaryBlock}

---

## Methodology, Research Preservation & Data Limits

- See [METHODOLOGY.md](./METHODOLOGY.md) for camera, motion, wheel-path geometry, and planned paired field-trial protocols.
- See \`data/research-evidence.json\` for structured machine-readable values consumed by \`/research\` and \`/demo\`.
- **Research Preservation & Citation:** [\`10.5281/zenodo.25728255\`](https://doi.org/10.5281/zenodo.25728255) (\`CC-BY-4.0\`, ORCID [\`0009-0003-9248-6174\`](https://orcid.org/0009-0003-9248-6174)) · See [\`CITATION.cff\`](../CITATION.cff).
`;

if (CHECK_ONLY) {
  const currentResultsDoc = fs.existsSync(RESULTS_DOC_PATH)
    ? fs.readFileSync(RESULTS_DOC_PATH, "utf8")
    : "";
  assert.equal(currentResultsDoc, fullResultsDoc, "docs/RESULTS.md is out of date. Run: node scripts/validate-research.mjs");

  const readme = fs.readFileSync(README_PATH, "utf8");
  const beginTag = "<!-- BEGIN:RESULTS_TABLES -->";
  const endTag = "<!-- END:RESULTS_TABLES -->";
  if (readme.includes(beginTag) && readme.includes(endTag)) {
    const startIdx = readme.indexOf(beginTag) + beginTag.length;
    const endIdx = readme.indexOf(endTag);
    const currentEmbed = readme.slice(startIdx, endIdx).trim();
    assert.equal(currentEmbed, summaryBlock.trim(), "README.md generated results block is out of date. Run: node scripts/validate-research.mjs");
  }
  console.log("Research evidence validation PASSED (JSON + docs/RESULTS.md + README.md in sync).");
} else {
  fs.mkdirSync(path.dirname(RESULTS_DOC_PATH), { recursive: true });
  fs.writeFileSync(RESULTS_DOC_PATH, fullResultsDoc, "utf8");

  if (fs.existsSync(README_PATH)) {
    const readme = fs.readFileSync(README_PATH, "utf8");
    const beginTag = "<!-- BEGIN:RESULTS_TABLES -->";
    const endTag = "<!-- END:RESULTS_TABLES -->";
    if (readme.includes(beginTag) && readme.includes(endTag)) {
      const updated =
        readme.slice(0, readme.indexOf(beginTag) + beginTag.length) +
        "\n\n" +
        summaryBlock +
        "\n\n" +
        readme.slice(readme.indexOf(endTag));
      fs.writeFileSync(README_PATH, updated, "utf8");
    }
  }
  console.log("Validated data/research-evidence.json and generated docs/RESULTS.md.");
}

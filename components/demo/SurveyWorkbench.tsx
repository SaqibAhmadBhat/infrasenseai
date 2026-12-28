"use client";

import dynamic from "next/dynamic";
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  CheckCircle2,
  CloudRain,
  Compass,
  Download,
  Eye,
  FileDown,
  Globe,
  Layers,
  List,
  Map as MapIcon,
  Pause,
  Play,
  RotateCcw,
  SkipBack,
  SkipForward,
  SlidersHorizontal,
  Sun,
  Moon,
  X,
} from "lucide-react";
import evidence from "@/data/research-evidence.json";
import {
  BENCHMARK_NUMBERS,
  SIMULATED_CORRIDORS,
  buildSelectedCorridorExportPayload,
  rankCorridorSegments,
  type CorridorId,
  type RankedSegmentSummary,
  type SurveyEvent,
} from "@/lib/surveyCorridors";
import type { EvaluationMethodId, VehicleGeometryProfile } from "@/lib/wheelPathFusion";
import {
  buildEngineeringPdfBytes,
  buildGeoJsonExport,
  buildKmlExport,
  buildKmzBytes,
} from "@/lib/geospatialExport";
import WheelPathDiagramSvg from "@/components/demo/WheelPathDiagramSvg";

// Deferred slippy tile layer — loaded only when judge explicitly toggles OpenStreetMap tiles
const LazyTileMapPreview = dynamic(() => import("@/components/demo/TileMapPreview"), {
  ssr: false,
  loading: () => (
    <div className="h-72 rounded-xl border border-border bg-background-3 flex items-center justify-center text-xs font-mono text-muted-foreground">
      Loading OpenStreetMap tile layer...
    </div>
  ),
});

const COPY = {
  en: {
    questionHeadline: "If you could inspect only three stretches of road today, which would you choose?",
    subtitle:
      "Deterministic 800 m road survey replay. Click any stretch, switch the inspection rule, inspect a bypassed pothole, and export the three selected stretches without login, camera permission, or server writes.",
    sourcePill: "SIMULATED CORRIDOR REPLAY · NO LIVE WRITES",
    guidedHeading: "90-Second Path",
    guideSteps: [
      { id: "replay", label: "1. Replay pass", hint: "Step or play through 800 m" },
      { id: "bypass", label: "2. See bypassed pothole", hint: "Inspect 0.12 g bypass (S02)" },
      { id: "compare", label: "3. Compare 3 methods", hint: "8/10 vs 6/10 in C1" },
      { id: "export", label: "4. Export 3 stretches", hint: "GeoJSON · KML · KMZ · PDF" },
    ],
    tabMap: "Survey Map & 3 Stretches",
    tabBypass: "Wheel-Path & Bypass Rule",
    tabSpecs: "System Scope & Hardware",
    monsoonLabel: "Illustrative Monsoon Layer (No historical district claims)",
    tileLabel: "OSM Street Tiles (Optional)",
    replayTitle: "Distance Timeline Replay",
    rankedTitle: "Ranked 100 m Stretches (Top 3 Selected)",
    evidenceTitle: "Linked Evidence Drawer",
    exportTitle: "Export Selected 3 Stretches",
    tamilNotice: null as string | null,
  },
  ta: {
    questionHeadline: "இன்று மூன்று சாலைப் பகுதிகளை மட்டுமே ஆய்வு செய்ய முடியுமானால், எவற்றைத் தேர்ந்தெடுப்பீர்கள்?",
    subtitle:
      "உள்நுழைவு, கேமரா அல்லது GPS அனுமதி இன்றி 800 மீ மாதிரி சாலை ஆய்வை இயக்கி, தவிர்க்கப்பட்ட பள்ளத்தைச் சோதித்து, மூன்று தேர்ந்தெடுக்கப்பட்ட பகுதிகளை ஏற்றுமதி செய்யலாம்.",
    sourcePill: "மாதிரி வழித்தட ஒத்திகை · நேரடி தரவு மாற்றம் இல்லை",
    guidedHeading: "90-வினாடி வழிகாட்டி",
    guideSteps: [
      { id: "replay", label: "1. ஆய்வை இயக்கு", hint: "0–800 மீ பயணம்" },
      { id: "bypass", label: "2. தவிர்த்த பள்ளம்", hint: "0.12 g உதாரணம் (S02)" },
      { id: "compare", label: "3. மூன்று முறைகள்", hint: "8/10 vs 6/10 ஒப்பீடு" },
      { id: "export", label: "4. ஏற்றுமதி செய்", hint: "GeoJSON · KML · KMZ · PDF" },
    ],
    tabMap: "சாலை வரைபடம் & 3 பகுதிகள்",
    tabBypass: "சக்கரப் பாதை & தவிர்ப்பு விதி",
    tabSpecs: "கணினி திறன் & வன்பொருள்",
    monsoonLabel: "மழைக்கால மாதிரி அடுக்கு (மாவட்ட வரலாறு அல்ல)",
    tileLabel: "OSM தெரு வரைபடம் (விருப்பம்)",
    replayTitle: "தூரக் காலவரிசை இயக்கம்",
    rankedTitle: "வரிசைப்படுத்தப்பட்ட 100 மீ பகுதிகள் (முதல் 3 தேர்வு)",
    evidenceTitle: "தொடர்புடைய ஆதாரப் பெட்டி",
    exportTitle: "தேர்ந்தெடுத்த 3 பகுதிகளை ஏற்றுமதி செய்",
    tamilNotice: "தமிழ் இடைமுக மொழிபெயர்ப்பு இயந்திர உதவியுடன் உருவாக்கப்பட்டது; களப் பொறியாளர் சரிபார்ப்பு நிலுவையில் உள்ளது.",
  },
};

function triggerBrowserDownload(filename: string, content: BlobPart, mime: string) {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export default function SurveyWorkbench() {
  const [corridorId, setCorridorId] = useState<CorridorId>("CORR-SIM-01");
  const [methodId, setMethodId] = useState<EvaluationMethodId>("D_fusion_wheel_path");
  const [lang, setLang] = useState<"en" | "ta">("en");
  const [themeMode, setThemeMode] = useState<"dark" | "light">("dark");
  const [activeTab, setActiveTab] = useState<"map" | "bypass" | "specs">("map");
  const [mobileView, setMobileView] = useState<"map" | "list">("map");
  const [useOsmTiles, setUseOsmTiles] = useState(false);
  const [showMonsoonLayer, setShowMonsoonLayer] = useState(false);

  // Deterministic replay chainage 0 .. 800 m in 25 m steps
  const [chainageM, setChainageM] = useState<number>(175);
  const [isPlaying, setIsPlaying] = useState(false);

  // Interactive selections
  const [selectedSegmentId, setSelectedSegmentId] = useState<string>("SIM1-NB-S02");
  const [selectedEventId, setSelectedEventId] = useState<string>("SIM1-E04");
  const [drawerOpenMobile, setDrawerOpenMobile] = useState(false);

  // Signature rule diagram state
  const [ruleScenario, setRuleScenario] = useState<"bypass" | "crossing" | "missing_signal">("bypass");
  const [vehicleProfile, setVehicleProfile] = useState<VehicleGeometryProfile>("two_track_corridor");
  const [exportStatus, setExportStatus] = useState<string | null>(null);

  const t = COPY[lang];
  const corridor = SIMULATED_CORRIDORS[corridorId];

  const { ranked, selectedReferenceSites, corridorReferenceTotal, methodMeta } = useMemo(
    () => rankCorridorSegments(corridorId, methodId),
    [corridorId, methodId]
  );

  const selectedBudgetSet = useMemo(
    () => new Set(ranked.filter((r) => r.selectedInBudget).map((r) => r.segmentId)),
    [ranked]
  );

  const activeSegment: RankedSegmentSummary =
    ranked.find((s) => s.segmentId === selectedSegmentId) ?? ranked[0];

  const segmentEvents = useMemo(
    () => corridor.events.filter((ev) => ev.segmentId === activeSegment.segmentId),
    [corridor.events, activeSegment.segmentId]
  );

  const activeEvent: SurveyEvent =
    corridor.events.find((e) => e.id === selectedEventId && e.corridorId === corridorId) ??
    segmentEvents[0] ??
    corridor.events[0];

  // Deterministic replay timer (respects prefers-reduced-motion cleanly)
  useEffect(() => {
    if (!isPlaying) return;
    const id = window.setInterval(() => {
      setChainageM((prev) => {
        const next = prev + 25;
        if (next > 800) {
          setIsPlaying(false);
          return 800;
        }
        return next;
      });
    }, 650);
    return () => window.clearInterval(id);
  }, [isPlaying]);

  const handleSelectCorridor = (nextId: CorridorId) => {
    setCorridorId(nextId);
    setIsPlaying(false);
    setChainageM(nextId === "CORR-SIM-01" ? 175 : 250);
    const firstRanked = rankCorridorSegments(nextId, methodId).ranked[0];
    setSelectedSegmentId(firstRanked.segmentId);
    const ev = SIMULATED_CORRIDORS[nextId].events.find((e) => e.segmentId === firstRanked.segmentId);
    if (ev) setSelectedEventId(ev.id);
  };

  const handleSelectSegment = (seg: RankedSegmentSummary) => {
    setSelectedSegmentId(seg.segmentId);
    setChainageM(seg.chainageStartM + 50);
    const firstEv = corridor.events.find((e) => e.segmentId === seg.segmentId);
    if (firstEv) setSelectedEventId(firstEv.id);
    setDrawerOpenMobile(true);
  };

  const handleGuideStep = (stepId: string) => {
    if (stepId === "replay") {
      setActiveTab("map");
      setChainageM(0);
      setIsPlaying(true);
    } else if (stepId === "bypass") {
      setCorridorId("CORR-SIM-01");
      setSelectedSegmentId("SIM1-NB-S02");
      setSelectedEventId("SIM1-E04");
      setChainageM(175);
      setIsPlaying(false);
      setRuleScenario("bypass");
      setActiveTab("bypass");
    } else if (stepId === "compare") {
      setActiveTab("map");
      setMethodId((prev) =>
        prev === "D_fusion_wheel_path"
          ? "C_fusion_no_wheel_path"
          : prev === "C_fusion_no_wheel_path"
            ? "A_repeated_camera"
            : "D_fusion_wheel_path"
      );
    } else if (stepId === "export") {
      handleExport("geojson");
    }
  };

  const handleExport = (fmt: "geojson" | "kml" | "kmz" | "pdf") => {
    const payload = buildSelectedCorridorExportPayload(corridorId, methodId);
    const baseName = `infrasense_${corridorId.toLowerCase()}_${methodId}`;
    if (fmt === "geojson") {
      const jsonStr = JSON.stringify(buildGeoJsonExport(payload), null, 2) + "\n";
      triggerBrowserDownload(`${baseName}.geojson`, jsonStr, "application/geo+json");
      setExportStatus(`Exported ${baseName}.geojson (3 selected stretches, depth=null, ${payload.provenanceLabel})`);
    } else if (fmt === "kml") {
      const kmlStr = buildKmlExport(payload);
      triggerBrowserDownload(`${baseName}.kml`, kmlStr, "application/vnd.google-earth.kml+xml");
      setExportStatus(`Exported ${baseName}.kml (valid KML 2.2 Placemarks & ExtendedData)`);
    } else if (fmt === "kmz") {
      const kmlStr = buildKmlExport(payload);
      const kmz = buildKmzBytes(kmlStr);
      triggerBrowserDownload(`${baseName}.kmz`, new Uint8Array(kmz), "application/vnd.google-earth.kmz");
      setExportStatus(`Exported ${baseName}.kmz (compressed archive containing doc.kml)`);
    } else {
      const pdfBytes = buildEngineeringPdfBytes(payload);
      triggerBrowserDownload(`${baseName}_field_report.pdf`, new Uint8Array(pdfBytes), "application/pdf");
      setExportStatus(`Exported ${baseName}_field_report.pdf (Engineering survey summary)`);
    }
  };

  const currentWaypointIdx = Math.min(
    corridor.waypoints.length - 1,
    Math.max(0, Math.round(chainageM / 25))
  );
  const currentWaypoint = corridor.waypoints[currentWaypointIdx];
  const currentChainageSeg =
    corridor.segments.find((s) => chainageM >= s.chainageStartM && chainageM <= s.chainageEndM) ??
    corridor.segments[0];

  const totalSelectedLengthM = ranked
    .filter((s) => s.selectedInBudget)
    .reduce((acc, s) => acc + s.lengthM, 0);

  return (
    <div
      className={`min-h-screen pt-20 pb-16 transition-colors duration-200 ${
        themeMode === "light" ? "workbench-light bg-background text-foreground" : "bg-background text-foreground"
      }`}
    >
      <div className="mx-auto max-w-7xl px-4 md:px-8 space-y-6">
        {/* Top Provenance, Language & Contrast Bar */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-5 border-b border-border">
          <div className="space-y-2 max-w-3xl">
            <div className="flex flex-wrap items-center gap-2">
              <span className="telemetry-badge">{t.sourcePill}</span>
              <Link
                href="/research"
                className="text-xs font-mono text-accent hover:underline focus-visible:outline-2 focus-visible:outline-accent rounded"
              >
                Benchmark Evidence (/research)
              </Link>
              <a
                href={evidence.archivalRecord.doiUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="text-xs font-mono text-muted-foreground hover:text-accent focus-visible:outline-2 focus-visible:outline-accent rounded"
              >
                DOI: {evidence.archivalRecord.doi}
              </a>
              <a
                href="/"
                className="text-xs font-mono text-muted-foreground hover:text-foreground focus-visible:outline-2 focus-visible:outline-accent rounded"
              >
                Operations Portal (/)
              </a>
            </div>

            <h1 className="text-2xl sm:text-3xl lg:text-4xl font-bold tracking-tight leading-tight text-balance">
              {t.questionHeadline}
            </h1>
            <p className="text-sm sm:text-base text-muted-foreground leading-relaxed">{t.subtitle}</p>
            {t.tamilNotice && (
              <p className="text-xs font-mono px-2.5 py-1.5 rounded-lg border border-amber/35 bg-amber/10 text-amber inline-block">
                {t.tamilNotice}
              </p>
            )}
          </div>

          {/* Global Workbench Switches */}
          <div className="flex flex-wrap items-center gap-2 self-start lg:self-end shrink-0">
            <div className="inline-flex rounded-lg border border-border bg-background-2 p-1" role="group" aria-label="Language toggle">
              <button
                type="button"
                onClick={() => setLang("en")}
                className={`px-3 py-1.5 rounded-md text-xs font-semibold min-h-[36px] transition-colors focus-visible:outline-2 focus-visible:outline-accent ${
                  lang === "en" ? "bg-accent text-accent-foreground" : "text-muted-foreground hover:text-foreground"
                }`}
              >
                EN
              </button>
              <button
                type="button"
                onClick={() => setLang("ta")}
                className={`px-3 py-1.5 rounded-md text-xs font-semibold font-tamil-safe min-h-[36px] transition-colors focus-visible:outline-2 focus-visible:outline-accent ${
                  lang === "ta" ? "bg-accent text-accent-foreground" : "text-muted-foreground hover:text-foreground"
                }`}
              >
                தமிழ்
              </button>
            </div>

            <button
              type="button"
              onClick={() => setThemeMode((m) => (m === "dark" ? "light" : "dark"))}
              aria-label={`Switch to ${themeMode === "dark" ? "light" : "dark"} workbench contrast`}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-border bg-background-2 text-xs font-medium text-foreground hover:border-border-bright min-h-[40px] focus-visible:outline-2 focus-visible:outline-accent"
            >
              {themeMode === "dark" ? <Sun className="w-3.5 h-3.5 text-amber" /> : <Moon className="w-3.5 h-3.5 text-accent" />}
              <span>{themeMode === "dark" ? "Light Surface" : "Graphite Dark"}</span>
            </button>
          </div>
        </div>

        {/* Optional Non-Blocking 90-Second Guided Path Strip */}
        <section aria-label={t.guidedHeading} className="rounded-xl border border-border bg-background-2 p-3.5">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
            <span className="text-[11px] font-mono font-bold uppercase tracking-wider text-accent shrink-0">
              {t.guidedHeading}
            </span>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-2 flex-1">
              {t.guideSteps.map((st) => (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => handleGuideStep(st.id)}
                  className="text-left px-3 py-2 rounded-lg border border-border bg-background-3 hover:border-accent/60 transition-colors focus-visible:outline-2 focus-visible:outline-accent"
                >
                  <div className="text-xs font-semibold text-foreground">{st.label}</div>
                  <div className="text-[11px] text-muted-foreground">{st.hint}</div>
                </button>
              ))}
            </div>
          </div>
        </section>

        {/* Corridor + Three-Method Side-by-Side Comparison Strip */}
        <section aria-label="Inspection method selector" className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
          <div className="lg:col-span-4 rounded-xl border border-border bg-background-2 p-4 flex flex-col justify-between gap-3">
            <div className="text-[11px] font-mono uppercase tracking-wider text-muted-foreground">
              Corridor &amp; Alignment Provenance
            </div>
            <div className="flex gap-2">
              {(["CORR-SIM-01", "CORR-SIM-02"] as CorridorId[]).map((cid) => (
                <button
                  key={cid}
                  type="button"
                  onClick={() => handleSelectCorridor(cid)}
                  className={`flex-1 px-3 py-2 rounded-lg border text-xs font-semibold transition-colors min-h-[42px] focus-visible:outline-2 focus-visible:outline-accent ${
                    corridorId === cid
                      ? "border-accent bg-accent/15 text-accent"
                      : "border-border bg-background-3 text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {cid === "CORR-SIM-01" ? "Corridor 1 (800 m)" : "Corridor 2 (800 m)"}
                </button>
              ))}
            </div>
            <div className="grid grid-cols-3 gap-2 text-xs font-mono tabular-nums pt-1 border-t border-border">
              <div>
                <div className="text-[10px] text-muted-foreground">GPS Length</div>
                <div className="font-bold">{corridor.computedLengthM} m</div>
              </div>
              <div>
                <div className="text-[10px] text-muted-foreground">Budget Selected</div>
                <div className="font-bold text-accent">{totalSelectedLengthM.toFixed(0)} m (3/8)</div>
              </div>
              <div>
                <div className="text-[10px] text-muted-foreground">Passes</div>
                <div className="font-bold">{corridor.passesRecorded} runs</div>
              </div>
            </div>
          </div>

          <div className="lg:col-span-8 rounded-xl border border-border bg-background-2 p-4 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-[11px] font-mono uppercase tracking-wider text-muted-foreground">
                Simulated 3-Stretch Method Comparison (10 reference sites/corridor)
              </span>
              <span className="text-[11px] font-mono text-accent">
                Active: {methodMeta.method} ({selectedReferenceSites}/{corridorReferenceTotal})
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              {BENCHMARK_NUMBERS.simulationComparison.methods.map((m) => {
                const active = methodId === m.id;
                const siteCount = corridorId === "CORR-SIM-01" ? m.corridor1SitesOf10 : m.corridor2SitesOf10;
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setMethodId(m.id as EvaluationMethodId)}
                    className={`text-left p-3 rounded-xl border transition-colors focus-visible:outline-2 focus-visible:outline-accent ${
                      active
                        ? "border-accent bg-accent/12"
                        : "border-border bg-background-3 hover:border-border-bright"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-foreground">{m.method}</span>
                      <span className="text-xs font-mono font-bold tabular-nums text-accent">
                        {siteCount}/10
                      </span>
                    </div>
                    <div className="mt-1.5 flex flex-wrap items-center justify-between gap-x-2 gap-y-0.5 text-[11px] font-mono tabular-nums text-muted-foreground">
                      <span className="whitespace-nowrap">2-corr: {m.totalSitesOf20}/20</span>
                      <span className="whitespace-nowrap">
                        Immed: {m.trueImmediateAlertsOf60}/60 · {m.falseImmediateAlerts} FA
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        {/* Primary Workbench Navigation Tabs */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-2" role="tablist" aria-label="Workbench Views">
            {[
              { id: "map", label: t.tabMap, icon: MapIcon },
              { id: "bypass", label: t.tabBypass, icon: SlidersHorizontal },
              { id: "specs", label: t.tabSpecs, icon: Layers },
            ].map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setActiveTab(tab.id as "map" | "bypass" | "specs")}
                  className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border text-xs sm:text-sm font-semibold min-h-[42px] transition-colors focus-visible:outline-2 focus-visible:outline-accent ${
                    active
                      ? "border-accent bg-accent text-accent-foreground"
                      : "border-border bg-background-2 text-foreground-dim hover:border-border-bright"
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>

          {activeTab === "map" && (
            <div className="flex md:hidden items-center gap-1.5">
              <button
                type="button"
                onClick={() => setMobileView("map")}
                className={`inline-flex items-center gap-1 px-3 py-2 rounded-lg border text-xs font-semibold min-h-[40px] ${
                  mobileView === "map"
                    ? "border-accent bg-accent/15 text-accent"
                    : "border-border bg-background-2 text-muted-foreground"
                }`}
              >
                <MapIcon className="w-3.5 h-3.5" />
                Map
              </button>
              <button
                type="button"
                onClick={() => setMobileView("list")}
                className={`inline-flex items-center gap-1 px-3 py-2 rounded-lg border text-xs font-semibold min-h-[40px] ${
                  mobileView === "list"
                    ? "border-accent bg-accent/15 text-accent"
                    : "border-border bg-background-2 text-muted-foreground"
                }`}
              >
                <List className="w-3.5 h-3.5" />
                List View
              </button>
            </div>
          )}
        </div>

        {/* TAB 1: WIDE MAP + COMPACT RANKED STRETCHES + TIMELINE + EXPORTS */}
        {activeTab === "map" && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
              {/* WIDE MAP PANEL */}
              <div
                className={`lg:col-span-8 rounded-2xl border border-border bg-background-2 p-4 sm:p-5 space-y-4 ${
                  mobileView === "list" ? "hidden md:block" : "block"
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Compass className="w-4 h-4 text-accent" />
                    <span className="font-mono text-xs font-bold uppercase tracking-wider text-foreground">
                      {lang === "ta" ? corridor.titleTa : corridor.title}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setShowMonsoonLayer((v) => !v)}
                      aria-pressed={showMonsoonLayer}
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-[11px] font-medium min-h-[34px] focus-visible:outline-2 focus-visible:outline-accent ${
                        showMonsoonLayer
                          ? "border-amber bg-amber/15 text-amber"
                          : "border-border bg-background-3 text-muted-foreground hover:text-foreground"
                      }`}
                    >
                      <CloudRain className="w-3.5 h-3.5" />
                      <span>{t.monsoonLabel}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setUseOsmTiles((v) => !v)}
                      aria-pressed={useOsmTiles}
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-[11px] font-medium min-h-[34px] focus-visible:outline-2 focus-visible:outline-accent ${
                        useOsmTiles
                          ? "border-accent bg-accent/15 text-accent"
                          : "border-border bg-background-3 text-muted-foreground hover:text-foreground"
                      }`}
                    >
                      <Globe className="w-3.5 h-3.5" />
                      <span>{t.tileLabel}</span>
                    </button>
                  </div>
                </div>

                {showMonsoonLayer && (
                  <div className="text-[11px] font-mono px-3 py-2 rounded-lg border border-amber/35 bg-amber/10 text-amber">
                    Illustrative Monsoon Overlay Active: Highlights sample drainage/pooling locations for monsoon risk workflow; contains zero historical district survey records.
                  </div>
                )}

                {useOsmTiles ? (
                  <LazyTileMapPreview
                    corridor={corridor}
                    selectedSegmentIds={selectedBudgetSet}
                    onFallbackVector={() => setUseOsmTiles(false)}
                  />
                ) : (
                  /* Offline-Safe Vector Geospatial Road Alignment SVG */
                  <div className="rounded-xl border border-border bg-background p-3 space-y-2">
                    <svg
                      viewBox="0 0 840 240"
                      className="w-full h-56 sm:h-64 rounded-lg bg-background-3 border border-border/60"
                      role="img"
                      aria-label={`Interactive road alignment schematic for ${corridor.title} showing 8 stretches of 100 m each`}
                    >
                      {/* Coordinate frame & compass */}
                      <text x="16" y="20" fill="#6b7a99" fontSize="10" fontFamily="monospace">
                        0 m ({corridor.waypoints[0].lat.toFixed(4)}, {corridor.waypoints[0].lon.toFixed(4)})
                      </text>
                      <text x="824" y="20" textAnchor="end" fill="#6b7a99" fontSize="10" fontFamily="monospace">
                        800 m ({corridor.waypoints[corridor.waypoints.length - 1].lat.toFixed(4)},{" "}
                        {corridor.waypoints[corridor.waypoints.length - 1].lon.toFixed(4)})
                      </text>

                      {/* 8 Directional 100 m stretches along x=[20..820] */}
                      {corridor.segments.map((seg) => {
                        const x0 = 20 + seg.chainageStartM;
                        const w = 96;
                        const halfH = seg.sampleWidthM * 3.8; // scaled carriageway width envelope
                        const cy = 115;
                        const inBudget = selectedBudgetSet.has(seg.segmentId);
                        const isFocused = activeSegment.segmentId === seg.segmentId;
                        const rankRow = ranked.find((r) => r.segmentId === seg.segmentId);

                        return (
                          <g
                            key={seg.segmentId}
                            onClick={() => rankRow && handleSelectSegment(rankRow)}
                            className="cursor-pointer"
                            tabIndex={0}
                            role="button"
                            aria-label={`${seg.segmentId}, Rank ${rankRow?.rank}, ${
                              inBudget ? "Selected in budget" : "Not selected"
                            }`}
                            onKeyDown={(e) => {
                              if ((e.key === "Enter" || e.key === " ") && rankRow) {
                                e.preventDefault();
                                handleSelectSegment(rankRow);
                              }
                            }}
                          >
                            {/* Carriageway width polygon */}
                            <rect
                              x={x0}
                              y={cy - halfH}
                              width={w}
                              height={halfH * 2}
                              rx="4"
                              fill={inBudget ? "#14b8a6" : "#64748b"}
                              opacity={isFocused ? 0.28 : inBudget ? 0.16 : 0.08}
                              stroke={isFocused ? "#e8edf5" : inBudget ? "#14b8a6" : "#475569"}
                              strokeWidth={isFocused ? 2.2 : inBudget ? 1.6 : 1}
                            />

                            {/* Optional Illustrative Monsoon Waterlogging Layer */}
                            {showMonsoonLayer && seg.monsoonWaterloggingRisk !== "low" && (
                              <rect
                                x={x0 + 4}
                                y={cy - halfH - 5}
                                width={w - 8}
                                height={6}
                                rx="2"
                                fill={seg.monsoonWaterloggingRisk === "elevated" ? "#ef4444" : "#f59e0b"}
                                opacity="0.6"
                              />
                            )}

                            {/* Wheel track centerlines */}
                            <line
                              x1={x0}
                              y1={cy - 10}
                              x2={x0 + w}
                              y2={cy - 10}
                              stroke="#14b8a6"
                              strokeWidth="1"
                              strokeDasharray="3 3"
                              opacity="0.6"
                            />
                            <line
                              x1={x0}
                              y1={cy + 10}
                              x2={x0 + w}
                              y2={cy + 10}
                              stroke="#14b8a6"
                              strokeWidth="1"
                              strokeDasharray="3 3"
                              opacity="0.6"
                            />

                            <text
                              x={x0 + w / 2}
                              y={cy - halfH - 12}
                              textAnchor="middle"
                              fill={inBudget ? "#14b8a6" : "#94a3b8"}
                              fontSize="10"
                              fontWeight={inBudget ? "bold" : "normal"}
                              fontFamily="monospace"
                            >
                              {seg.segmentId.slice(-3)} {inBudget ? `★#${rankRow?.rank}` : `#${rankRow?.rank}`}
                            </text>
                            <text
                              x={x0 + w / 2}
                              y={cy + halfH + 14}
                              textAnchor="middle"
                              fill="#6b7a99"
                              fontSize="8.5"
                              fontFamily="monospace"
                            >
                              {seg.sampleWidthM.toFixed(1)}m · {seg.referencePotholeSites}ref
                            </text>
                          </g>
                        );
                      })}

                      {/* Plot defect & asset symbols (distinct geometry + color) */}
                      {corridor.events.map((ev) => {
                        const px = 20 + ev.chainageM;
                        const py = 115 + Math.max(-24, Math.min(24, (ev.yLateralM ?? 0) * 8));
                        const selected = ev.id === activeEvent.id;

                        if (ev.implementationStatus !== "active_class") {
                          return (
                            <g
                              key={ev.id}
                              transform={`translate(${px}, ${ev.category === "road_asset" ? 56 : 168})`}
                              onClick={() => {
                                setSelectedEventId(ev.id);
                                setSelectedSegmentId(ev.segmentId);
                                setDrawerOpenMobile(true);
                              }}
                              className="cursor-pointer"
                            >
                              <rect
                                x="-4"
                                y="-4"
                                width="8"
                                height="8"
                                fill={ev.category === "road_asset" ? "#6b7a99" : "#f59e0b"}
                                stroke={selected ? "#ffffff" : "#06080f"}
                                strokeWidth="1.5"
                              />
                            </g>
                          );
                        }

                        const color =
                          ev.wheelPathCase === "LIKELY_BYPASS"
                            ? "#14b8a6"
                            : ev.wheelPathCase === "LIKELY_CROSSING"
                              ? "#ef4444"
                              : "#f59e0b";

                        return (
                          <g
                            key={ev.id}
                            transform={`translate(${px}, ${py})`}
                            onClick={() => {
                              setSelectedEventId(ev.id);
                              setSelectedSegmentId(ev.segmentId);
                              setChainageM(Math.round(ev.chainageM / 25) * 25);
                              setDrawerOpenMobile(true);
                            }}
                            className="cursor-pointer"
                          >
                            <circle
                              cx="0"
                              cy="0"
                              r={selected ? 7 : 5}
                              fill={ev.wheelPathCase === "LIKELY_BYPASS" ? "transparent" : color}
                              stroke={color}
                              strokeWidth="2.2"
                            />
                            {ev.wheelPathCase === "UNCERTAIN_PATH_OR_TELEMETRY" && (
                              <text x="0" y="3" textAnchor="middle" fill="#06080f" fontSize="8" fontWeight="bold">
                                ?
                              </text>
                            )}
                          </g>
                        );
                      })}

                      {/* Active survey replay cursor along road alignment */}
                      <g transform={`translate(${20 + chainageM}, 115)`}>
                        <line x1="0" y1="-44" x2="0" y2="44" stroke="#f8fafc" strokeWidth="1.5" strokeDasharray="2 2" />
                        <rect x="-7" y="-5" width="14" height="10" rx="2" fill="#f59e0b" stroke="#06080f" strokeWidth="1.5" />
                      </g>

                      {/* 100 m scale bar */}
                      <line x1="20" y1="222" x2="120" y2="222" stroke="#94a3b8" strokeWidth="2" />
                      <line x1="20" y1="217" x2="20" y2="227" stroke="#94a3b8" strokeWidth="1.5" />
                      <line x1="120" y1="217" x2="120" y2="227" stroke="#94a3b8" strokeWidth="1.5" />
                      <text x="128" y="225" fill="#94a3b8" fontSize="9.5" fontFamily="monospace">
                        100 m stretch · N↑
                      </text>
                    </svg>

                    {/* Original Symbol Legend (not color-only!) */}
                    <div className="flex flex-wrap gap-x-4 gap-y-1 text-[11px] font-mono text-muted-foreground">
                      <span>● Crossing Strike (Red)</span>
                      <span>○ Bypassed Pothole (Teal Ring)</span>
                      <span>(?) Missing Telemetry Fallback (Amber)</span>
                      <span>■ Annotated Asset / Defect Example</span>
                      <span>▬ Replay Position ({chainageM} m)</span>
                    </div>
                  </div>
                )}

                {/* DETERMINISTIC REPLAY TIMELINE & KEYBOARD CONTROLS */}
                <div className="rounded-xl border border-border bg-background-3 p-3.5 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-mono font-semibold text-foreground">{t.replayTitle}</span>
                    <span className="text-xs font-mono tabular-nums text-accent">
                      {chainageM} / 800 m · {currentChainageSeg.segmentId} · {currentWaypoint.lat.toFixed(5)},{" "}
                      {currentWaypoint.lon.toFixed(5)} · {currentWaypoint.speedMps.toFixed(1)} m/s
                    </span>
                  </div>

                  <div className="flex items-center gap-3">
                    <input
                      type="range"
                      min={0}
                      max={800}
                      step={25}
                      value={chainageM}
                      onChange={(e) => {
                        setIsPlaying(false);
                        setChainageM(Number(e.target.value));
                      }}
                      aria-label="Corridor distance timeline in meters"
                      className="flex-1 accent-[#14b8a6] cursor-pointer"
                    />
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setIsPlaying((p) => !p)}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-accent text-accent-foreground text-xs font-semibold min-h-[38px] focus-visible:outline-2 focus-visible:outline-foreground"
                    >
                      {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                      <span>{isPlaying ? "Pause" : "Play Pass"}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setIsPlaying(false);
                        setChainageM((c) => Math.max(0, c - 25));
                      }}
                      className="inline-flex items-center gap-1 px-3 py-2 rounded-lg border border-border bg-background-2 text-xs font-medium min-h-[38px] hover:border-border-bright"
                    >
                      <SkipBack className="w-3.5 h-3.5" />
                      -25 m
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setIsPlaying(false);
                        setChainageM((c) => Math.min(800, c + 25));
                      }}
                      className="inline-flex items-center gap-1 px-3 py-2 rounded-lg border border-border bg-background-2 text-xs font-medium min-h-[38px] hover:border-border-bright"
                    >
                      <SkipForward className="w-3.5 h-3.5" />
                      +25 m
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setIsPlaying(true);
                        setChainageM(0);
                      }}
                      className="inline-flex items-center gap-1 px-3 py-2 rounded-lg border border-border bg-background-2 text-xs font-medium min-h-[38px] hover:border-border-bright"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      Restart
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setIsPlaying(false);
                        setChainageM(corridorId === "CORR-SIM-01" ? 175 : 250);
                        setMethodId("D_fusion_wheel_path");
                        setSelectedSegmentId(corridorId === "CORR-SIM-01" ? "SIM1-NB-S02" : "SIM2-EB-S03");
                        setSelectedEventId(corridorId === "CORR-SIM-01" ? "SIM1-E04" : "SIM2-E03");
                      }}
                      className="ml-auto px-3 py-2 rounded-lg border border-border bg-background-2 text-xs font-medium min-h-[38px] hover:border-border-bright"
                    >
                      Reset View
                    </button>
                  </div>
                </div>
              </div>

              {/* COMPACT RANKED STRETCHES LIST (Always visible on desktop, selectable on mobile) */}
              <div
                className={`lg:col-span-4 rounded-2xl border border-border bg-background-2 p-4 space-y-3 ${
                  mobileView === "map" ? "hidden md:block" : "block"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-xs font-mono font-bold uppercase tracking-wider text-muted-foreground">
                    {t.rankedTitle}
                  </h2>
                  <span className="text-xs font-mono text-accent tabular-nums">
                    {selectedReferenceSites}/{corridorReferenceTotal} sites
                  </span>
                </div>

                <div className="space-y-2 max-h-[430px] overflow-y-auto pr-1">
                  {ranked.map((seg) => {
                    const isActive = seg.segmentId === activeSegment.segmentId;
                    return (
                      <button
                        key={seg.segmentId}
                        type="button"
                        onClick={() => handleSelectSegment(seg)}
                        className={`w-full text-left p-3 rounded-xl border transition-colors focus-visible:outline-2 focus-visible:outline-accent ${
                          isActive
                            ? "border-accent bg-accent/15"
                            : seg.selectedInBudget
                              ? "border-accent/40 bg-background-3 hover:border-accent"
                              : "border-border bg-background-3/50 opacity-80 hover:opacity-100"
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono text-xs font-bold text-foreground">
                            #{seg.rank} · {seg.segmentId}
                          </span>
                          <span
                            className={`text-[10px] font-mono px-2 py-0.5 rounded font-semibold ${
                              seg.selectedInBudget
                                ? "bg-accent/20 text-accent border border-accent/40"
                                : "bg-muted text-muted-foreground border border-border"
                            }`}
                          >
                            {seg.selectedInBudget ? "SELECTED" : "DEFERRED"}
                          </span>
                        </div>
                        <div className="mt-1.5 grid grid-cols-3 gap-1 text-[11px] font-mono tabular-nums text-muted-foreground">
                          <span>Len: {seg.lengthM}m</span>
                          <span>Width: {seg.sampleWidthM.toFixed(1)}m</span>
                          <span>Cov: {seg.coveragePct}%</span>
                        </div>
                        <div className="mt-1 flex items-center justify-between text-[11px] text-foreground-dim">
                          <span>
                            Passes: {seg.passCount} · Retained: {seg.retainedSiteCount}
                          </span>
                          <span className="font-mono text-accent">Ref sites: {seg.referencePotholeSites}</span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* LINKED EVIDENCE DRAWER + EXPORTS */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
              {/* Evidence Drawer (Desktop inline + accessible mobile panel) */}
              <div className="lg:col-span-8 rounded-2xl border border-border bg-background-2 p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3">
                  <div>
                    <span className="text-[11px] font-mono uppercase tracking-wider text-accent">
                      {t.evidenceTitle} · {activeSegment.segmentId}
                    </span>
                    <h2 className="text-lg font-bold text-foreground">
                      {activeEvent.id}: {activeEvent.featureType} ({activeEvent.sourceProvenance})
                    </h2>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {segmentEvents.map((ev) => (
                      <button
                        key={ev.id}
                        type="button"
                        onClick={() => setSelectedEventId(ev.id)}
                        className={`px-2.5 py-1.5 rounded-lg border text-[11px] font-mono transition-colors ${
                          ev.id === activeEvent.id
                            ? "border-accent bg-accent/15 text-accent font-bold"
                            : "border-border bg-background-3 text-muted-foreground hover:text-foreground"
                        }`}
                      >
                        {ev.id} · {ev.featureType}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs font-mono tabular-nums">
                  <div className="p-3 rounded-lg border border-border bg-background-3">
                    <div className="text-[10px] text-muted-foreground uppercase">Location</div>
                    <div className="font-semibold text-foreground mt-0.5">
                      {activeEvent.lat.toFixed(5)}, {activeEvent.lon.toFixed(5)}
                    </div>
                  </div>
                  <div className="p-3 rounded-lg border border-border bg-background-3">
                    <div className="text-[10px] text-muted-foreground uppercase">Wheel-Path Case</div>
                    <div className="font-semibold text-accent mt-0.5">{activeEvent.wheelPathCase}</div>
                  </div>
                  <div className="p-3 rounded-lg border border-border bg-background-3">
                    <div className="text-[10px] text-muted-foreground uppercase">Peak Accel / Cam</div>
                    <div className="font-semibold text-foreground mt-0.5">
                      {activeEvent.vibPeakG !== null ? `${activeEvent.vibPeakG.toFixed(2)} g` : "missing"} ·{" "}
                      {activeEvent.cameraConfidence.toFixed(2)}
                    </div>
                  </div>
                  <div className="p-3 rounded-lg border border-border bg-background-3">
                    <div className="text-[10px] text-muted-foreground uppercase">Passes / Status</div>
                    <div className="font-semibold text-foreground mt-0.5">
                      {activeEvent.passHistory} ({activeEvent.passCount}×)
                    </div>
                  </div>
                </div>

                <div className="rounded-xl border border-border bg-background p-3.5 text-xs space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono px-2 py-0.5 rounded bg-background-3 border border-border">
                      {activeEvent.implementationStatus === "active_class"
                        ? "Pothole Detector Target (Simulated)"
                        : "Annotated Example (Non-Automated Class)"}
                    </span>
                    <span className="font-mono text-muted-foreground">
                      Segment sample width: {activeSegment.sampleWidthM.toFixed(1)} m ({activeSegment.widthBasis})
                    </span>
                  </div>
                  <p className="text-foreground-dim leading-relaxed">{activeEvent.notes}</p>
                </div>
              </div>

              {/* Open Standards Export Panel */}
              <div className="lg:col-span-4 rounded-2xl border border-border bg-background-2 p-5 space-y-4">
                <div>
                  <span className="text-[11px] font-mono uppercase tracking-wider text-accent flex items-center gap-1.5">
                    <Download className="w-3.5 h-3.5" />
                    {t.exportTitle}
                  </span>
                  <p className="text-xs text-muted-foreground mt-1 leading-relaxed">
                    Exports the top 3 selected stretches and contained features for {methodMeta.method}. Coordinates,
                    units, provenance tags, and null unmeasured depth values are preserved.
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  {[
                    { id: "geojson" as const, label: "GeoJSON (.geojson)" },
                    { id: "kml" as const, label: "KML (.kml)" },
                    { id: "kmz" as const, label: "KMZ (.kmz)" },
                    { id: "pdf" as const, label: "Field Report (.pdf)" },
                  ].map((btn) => (
                    <button
                      key={btn.id}
                      type="button"
                      onClick={() => handleExport(btn.id)}
                      className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-lg border border-border bg-background-3 text-xs font-semibold text-foreground hover:border-accent hover:text-accent min-h-[42px] transition-colors focus-visible:outline-2 focus-visible:outline-accent"
                    >
                      <FileDown className="w-3.5 h-3.5 shrink-0" />
                      <span>{btn.label}</span>
                    </button>
                  ))}
                </div>

                {exportStatus && (
                  <div className="text-[11px] font-mono px-3 py-2 rounded-lg border border-accent/40 bg-accent/10 text-accent flex items-start gap-2">
                    <CheckCircle2 className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                    <span>{exportStatus}</span>
                  </div>
                )}

                <div className="text-[11px] text-muted-foreground border-t border-border pt-3">
                  Note: Engineering Field Report PDF summarizes these selected corridor records — distinct from any conference presentation deck.
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: SIGNATURE WHEEL-PATH & BYPASS INTERACTION */}
        {activeTab === "bypass" && (
          <section className="rounded-2xl border border-border bg-background-2 p-5 sm:p-7 space-y-5">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-border pb-4">
              <div>
                <span className="section-label block mb-1">SIGNATURE INTERACTION · WHEEL-PATH RULE LAB</span>
                <h2 className="text-xl sm:text-2xl font-bold tracking-tight">
                  Bypass vs Crossing vs Missing Signal
                </h2>
                <p className="text-xs sm:text-sm text-muted-foreground mt-1">
                  Executes the same TypeScript rule verified against the Python reference (`research/fuse_and_rank.py`).
                </p>
              </div>

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => setVehicleProfile("two_track_corridor")}
                  className={`px-3 py-2 rounded-lg border text-xs font-semibold min-h-[38px] ${
                    vehicleProfile === "two_track_corridor"
                      ? "border-accent bg-accent/15 text-accent"
                      : "border-border bg-background-3 text-muted-foreground"
                  }`}
                >
                  Two-Track Vehicle (2.05 m)
                </button>
                <button
                  type="button"
                  onClick={() => setVehicleProfile("single_path_two_wheeler_illustrative")}
                  className={`px-3 py-2 rounded-lg border text-xs font-semibold min-h-[38px] ${
                    vehicleProfile === "single_path_two_wheeler_illustrative"
                      ? "border-amber bg-amber/15 text-amber"
                      : "border-border bg-background-3 text-muted-foreground"
                  }`}
                >
                  Single-Path 2-Wheeler [Illustrative]
                </button>
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              {(["bypass", "crossing", "missing_signal"] as const).map((sid) => {
                const scMap = {
                  bypass: lang === "ta" ? "1. சக்கரம் தவிர்த்த பள்ளம் (0.70 / 0.12 g)" : "1. Likely Bypass (0.70 cam · 0.12 g)",
                  crossing: lang === "ta" ? "2. சக்கரம் ஏறிய பள்ளம் (0.70 / 1.26 g)" : "2. Likely Crossing (0.70 cam · 1.26 g)",
                  missing_signal: lang === "ta" ? "3. சமிக்ஞை இழப்பு (Fallback Parity)" : "3. Missing / Uncertain Signal (Parity)",
                };
                return (
                  <button
                    key={sid}
                    type="button"
                    onClick={() => setRuleScenario(sid)}
                    className={`px-3.5 py-2 rounded-lg border text-xs font-semibold min-h-[40px] ${
                      ruleScenario === sid
                        ? "border-accent bg-accent text-accent-foreground"
                        : "border-border bg-background-3 text-foreground-dim hover:border-border-bright"
                    }`}
                  >
                    {scMap[sid]}
                  </button>
                );
              })}
            </div>

            <WheelPathDiagramSvg scenarioId={ruleScenario} profile={vehicleProfile} lang={lang} />
          </section>
        )}

        {/* TAB 3: SURVEY CAPABILITIES & HARDWARE BOUNDARY */}
        {activeTab === "specs" && (
          <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {[
              {
                num: "01",
                title: "GPS Alignment & Length Check",
                status: "OPERATIONAL IN REPLAY",
                body: `Computes corridor (${corridor.computedLengthM} m) and segment lengths directly from ${corridor.waypoints.length} ordered waypoints via Haversine distance, filtering (0,0) and stale (>2.0 s) fixes.`,
              },
              {
                num: "02",
                title: "Road Width Profile & Calibration Basis",
                status: "SAMPLE PROJECTION BASIS",
                body: "Displays sample carriageway width changes (e.g., 7.2 m tapering to 6.4 m at S03 culvert) tied to calibrated pinhole intrinsics (fx=920 px, h=1.85 m, pitch=12°).",
              },
              {
                num: "03",
                title: "Defects & Roadside Asset Taxonomy",
                status: "POTHOLE ACTIVE · OTHERS ANNOTATED",
                body: "Baseline checkpoints detect potholes only. Cracks, edge damage, waterlogging, streetlights, bus stops, culverts, drains, and road signs are surfaced strictly as annotated sample records.",
              },
              {
                num: "04",
                title: "Hands-Free Capture & Offline Hardware",
                status: "SMARTPHONE CORE · ESP32 OPTIONAL",
                body: "Smartphone camera + browser replay run without external hardware. Optional ESP32 MPU6050 (±8 g, 100 Hz target, local CSV) is kept strictly separate from legacy SW-420 ADC triggers.",
              },
              {
                num: "05",
                title: "Wheel-Path Budget Selection",
                status: "SIMULATED (16/20 VS 13/20)",
                body: `Wheel-aware fusion reached ${evidence.simulationComparison.methods[2].corridor1SitesOf10}/10 and ${evidence.simulationComparison.methods[2].corridor2SitesOf10}/10 reference sites across two simulated corridors vs 6/10 and 7/10 for conventional fusion.`,
              },
              {
                num: "06",
                title: "Unimplemented Capabilities Disclosed",
                status: "NOT CLAIMED AS VERIFIED",
                body: "Physical defect depth (mm), sonar sensing, certified repair cost savings, smartphone inference latency, and paired field accuracy are unmeasured and marked null / pending.",
              },
            ].map((item) => (
              <div key={item.num} className="rounded-2xl border border-border bg-background-2 p-5 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-xs font-bold text-accent">SPEC · {item.num}</span>
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded border border-border bg-background-3 text-foreground-dim">
                    {item.status}
                  </span>
                </div>
                <h3 className="font-bold text-base text-foreground">{item.title}</h3>
                <p className="text-xs text-muted-foreground leading-relaxed">{item.body}</p>
              </div>
            ))}
          </section>
        )}

        {/* Accessible Mobile Evidence Sheet Modal (for phones < 768px) */}
        {drawerOpenMobile && (
          <div
            className="md:hidden fixed inset-x-0 bottom-0 z-50 rounded-t-2xl border-t border-accent/50 bg-background-2 p-4 shadow-2xl space-y-3"
            role="dialog"
            aria-label="Mobile Segment Evidence Sheet"
          >
            <div className="flex items-center justify-between">
              <span className="font-mono text-xs font-bold text-accent">
                {activeSegment.segmentId} · {activeEvent.id}
              </span>
              <button
                type="button"
                onClick={() => setDrawerOpenMobile(false)}
                aria-label="Close evidence sheet"
                className="p-2 rounded-lg border border-border text-foreground min-w-[40px] min-h-[40px] flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs text-foreground-dim">
              {activeEvent.featureType} ({activeEvent.wheelPathCase}) · Peak:{" "}
              {activeEvent.vibPeakG !== null ? `${activeEvent.vibPeakG.toFixed(2)} g` : "missing"} · Width:{" "}
              {activeSegment.sampleWidthM.toFixed(1)} m
            </p>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => {
                  setDrawerOpenMobile(false);
                  setActiveTab("bypass");
                }}
                className="flex-1 py-2.5 rounded-lg bg-accent text-accent-foreground text-xs font-semibold inline-flex items-center justify-center gap-1"
              >
                <Eye className="w-3.5 h-3.5" />
                Inspect Bypass Rule
              </button>
              <button
                type="button"
                onClick={() => handleExport("geojson")}
                className="flex-1 py-2.5 rounded-lg border border-border bg-background-3 text-xs font-semibold"
              >
                Export GeoJSON
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  Activity,
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Camera,
  CheckCircle2,
  Cpu,
  ExternalLink,
  Layers,
  MapPin,
  Maximize2,
  Minimize2,
  Radio,
  RefreshCw,
  Shield,
  Sparkles,
  Users,
  Zap,
} from "lucide-react";

interface PotholeItem {
  id: number;
  lat: number;
  lng: number;
  severity: "low" | "medium" | "high" | "critical";
  source: "ai_camera" | "esp32_sensor" | "manual";
  status: string;
  road_name: string | null;
  confidence: number;
  cost: number;
  detected_at: string;
}

interface AnalyticsSummary {
  potholes: {
    total: number;
    detected: number;
    confirmed: number;
    inRepair: number;
    repaired: number;
    roadHealthIndex: number;
    recentDetections: PotholeItem[];
  };
  sensors: {
    totalReadings: number;
    activeDeviceCount: number;
    potholeDetections: number;
  };
}

const SLIDES = [
  { id: "vision", num: "01", title: "Problem & Vision", tag: "EXEC SUMMARY" },
  { id: "architecture", num: "02", title: "AIoT Architecture", tag: "SYSTEM DESIGN" },
  { id: "simulator", num: "03", title: "Live Telemetry & Simulator", tag: "INTERACTIVE DEMO" },
  { id: "roles", num: "04", title: "Multi-Role Platform", tag: "WORKFLOW" },
  { id: "validation", num: "05", title: "Field Validation & Deploy", tag: "TRACTION" },
] as const;

const PIPELINE_NODES = [
  {
    id: "esp32",
    label: "ESP32 + SW-420 + GPS",
    role: "Edge Hardware Node",
    metric: "GPIO 34 · 15s Sync",
    detail:
      "Continuously samples vertical road shock intensity and NEO-6M GPS coordinates inside moving vehicles, pushing telemetry packets to ThingSpeak Channel 3299005.",
    sample: '{ "deviceId": "ESP32-VIB-01", "vibrationLevel": 84.6, "lat": 8.7139, "lng": 77.7567 }',
  },
  {
    id: "vision",
    label: "YOLOv8 Vision Service",
    role: "FastAPI Edge Inference",
    metric: "yolov8n · Multi-frame",
    detail:
      "Runs real-time pothole bounding-box inference on road camera frames, computing pixel area, estimated cavity depth (0.05m), and automated repair budget in INR.",
    sample: '{ "severity": "critical", "confidence": 0.94, "bboxWidth": 180, "bboxHeight": 115 }',
  },
  {
    id: "fusion",
    label: "NextGen Fusion Engine",
    role: "Consensus & Deduplication",
    metric: "GPS Radius · Cost Est.",
    detail:
      "Correlates vision detections with inertial vibration spikes within spatial proximity, filters duplicate triggers, and assigns Critical/High/Medium/Low priority.",
    sample: '{ "fusedScore": 0.92, "estimatedVolumeM3": 0.021, "repairCostINR": 3450 }',
  },
  {
    id: "dispatch",
    label: "GIS Command & Citizen Alerts",
    role: "Actionable Operations",
    metric: "Live Map · PDF Reports",
    detail:
      "Updates municipal heatmaps, dispatches repair crews through Detected → Confirmed → In Repair → Repaired lifecycles, and warns nearby drivers.",
    sample: '{ "status": "confirmed", "jurisdiction": "Tirunelveli, Tamil Nadu" }',
  },
];

export default function DemoPresentation() {
  const [activeSlide, setActiveSlide] = useState(0);
  const [viewMode, setViewMode] = useState<"deck" | "scroll">("deck");
  const [selectedNode, setSelectedNode] = useState(PIPELINE_NODES[0].id);
  const [activeRole, setActiveRole] = useState<"admin" | "citizen" | "superadmin">("admin");

  const [analytics, setAnalytics] = useState<AnalyticsSummary | null>(null);
  const [tsFeedCount, setTsFeedCount] = useState<number>(0);
  const [loading, setLoading] = useState(true);
  const [simulating, setSimulating] = useState<string | null>(null);
  const [simMessage, setSimMessage] = useState<string | null>(null);

  const fetchTelemetrySnapshot = useCallback(async () => {
    const [aRes, tRes] = await Promise.all([
      fetch("/api/analytics"),
      fetch("/api/thingspeak/latest?results=10"),
    ]);
    const aJson = aRes.ok ? await aRes.json() : null;
    const tJson = tRes.ok ? await tRes.json() : null;
    return {
      analyticsData: (aJson?.data as AnalyticsSummary) || null,
      feedCount: Array.isArray(tJson?.data?.feeds) ? tJson.data.feeds.length : 0,
    };
  }, []);

  const loadLiveTelemetry = useCallback(async () => {
    try {
      setLoading(true);
      const { analyticsData, feedCount } = await fetchTelemetrySnapshot();
      if (analyticsData) setAnalytics(analyticsData);
      setTsFeedCount(feedCount);
    } catch {
      // Keep UI resilient
    } finally {
      setLoading(false);
    }
  }, [fetchTelemetrySnapshot]);

  useEffect(() => {
    let active = true;
    fetchTelemetrySnapshot()
      .then(({ analyticsData, feedCount }) => {
        if (!active) return;
        if (analyticsData) setAnalytics(analyticsData);
        setTsFeedCount(feedCount);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [fetchTelemetrySnapshot]);

  useEffect(() => {
    if (viewMode !== "deck") return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight") {
        setActiveSlide((prev) => Math.min(SLIDES.length - 1, prev + 1));
      } else if (e.key === "ArrowLeft") {
        setActiveSlide((prev) => Math.max(0, prev - 1));
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [viewMode]);

  const triggerSimulatedVision = async () => {
    try {
      setSimulating("vision");
      setSimMessage(null);
      const jitterLat = 8.712 + (Math.random() - 0.5) * 0.025;
      const jitterLng = 77.728 + (Math.random() - 0.5) * 0.025;
      const res = await fetch("/api/pothole", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          lat: Number(jitterLat.toFixed(5)),
          lng: Number(jitterLng.toFixed(5)),
          severity: "high",
          source: "ai_camera",
          roadName: "Demo Corridor · Palayamkottai Ring Rd",
          confidence: 0.93,
          bboxWidth: 165,
          bboxHeight: 110,
          description: "Live presentation simulation: YOLOv8 high-severity surface cavity",
        }),
      });
      if (res.ok) {
        const created = await res.json();
        setSimMessage(
          `YOLOv8 detection logged (#${created.data?.id}) — Est. repair ₹${created.data?.cost ?? 1450}`
        );
        await loadLiveTelemetry();
      }
    } finally {
      setSimulating(null);
    }
  };

  const triggerSimulatedSensor = async () => {
    try {
      setSimulating("sensor");
      setSimMessage(null);
      const vib = Number((78 + Math.random() * 19).toFixed(1));
      const res = await fetch("/api/sensor", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          deviceId: "ESP32-DEMO-01",
          vibrationLevel: vib,
          lat: 8.6985,
          lng: 77.7342,
          potholeDetected: true,
        }),
      });
      if (res.ok) {
        setSimMessage(`ESP32 spike recorded (${vib} units) — hazard auto-promoted to live feed`);
        await loadLiveTelemetry();
      }
    } finally {
      setSimulating(null);
    }
  };

  const shouldShow = (idx: number) => viewMode === "scroll" || activeSlide === idx;
  const activePipeline = PIPELINE_NODES.find((n) => n.id === selectedNode) || PIPELINE_NODES[0];

  const severityBadge = (sev: string) => {
    if (sev === "critical") return "bg-danger/15 text-danger border-danger/30";
    if (sev === "high") return "bg-amber/15 text-amber border-amber/30";
    if (sev === "medium") return "bg-accent/15 text-accent border-accent/30";
    return "bg-muted text-muted-foreground border-border";
  };

  return (
    <div className="min-h-screen pt-20 pb-16 bg-background relative overflow-hidden">
      <div className="absolute inset-0 bg-grid pointer-events-none opacity-60" />

      <div className="relative z-10 mx-auto max-w-7xl px-4 md:px-8">
        {/* Presenter Control Bar */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-6 mb-6 border-b border-border">
          <div>
            <div className="flex items-center gap-2.5 flex-wrap mb-2">
              <span className="status-pill status-pill-prototype">
                <span className="w-1.5 h-1.5 rounded-full bg-accent animate-pulse" />
                INTERACTIVE DEMO PRESENTATION
              </span>
              <span className="telemetry-badge">
                <Radio className="w-2.5 h-2.5" />
                THINGSPEAK CH 3299005 · {tsFeedCount} LIVE FEEDS
              </span>
            </div>
            <h1 className="text-2xl sm:text-3xl md:text-4xl font-bold tracking-tight">
              InfraSense<span className="text-accent">.</span>AI Live Walkthrough
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              onClick={() => setViewMode(viewMode === "deck" ? "scroll" : "deck")}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-border bg-background-2 text-xs font-semibold text-foreground-dim hover:border-border-bright hover:text-foreground transition-colors"
            >
              {viewMode === "deck" ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
              {viewMode === "deck" ? "Scroll View" : "Slide Deck"}
            </button>

            <a
              href="/app"
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-accent text-accent-foreground text-xs sm:text-sm font-semibold hover:bg-accent/90 transition-colors shadow-lg shadow-accent/15"
            >
              Launch Full App
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>
        </div>

        {/* Slide Navigation Tabs (Always responsive) */}
        {viewMode === "deck" && (
          <div className="mb-6">
            <div className="flex items-center gap-2 overflow-x-auto pb-2">
              {SLIDES.map((s, idx) => (
                <button
                  key={s.id}
                  onClick={() => setActiveSlide(idx)}
                  className={`shrink-0 flex items-center gap-2 px-3.5 py-2 rounded-lg border text-xs font-medium transition-all ${
                    activeSlide === idx
                      ? "border-accent bg-accent/10 text-accent"
                      : "border-border bg-background-2 text-muted-foreground hover:text-foreground hover:border-border-bright"
                  }`}
                >
                  <span className="font-mono font-bold">{s.num}</span>
                  <span>{s.title}</span>
                </button>
              ))}
            </div>
          </div>
        )}

        <div className="space-y-8">
          {/* SLIDE 1: PROBLEM & VISION */}
          {shouldShow(0) && (
            <section className="rounded-2xl border border-border bg-background-2 p-6 sm:p-8 md:p-10 shadow-2xl shadow-black/40">
              <div className="flex items-center justify-between gap-4 mb-6">
                <span className="section-label text-accent">SLIDE 01 · PROBLEM & VISION</span>
                <span className="text-xs font-mono text-muted-foreground">Sense · Map · Analyze · Prioritize</span>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
                <div className="lg:col-span-7 space-y-5">
                  <h2 className="text-2xl sm:text-3xl md:text-4xl font-bold tracking-tight leading-tight">
                    Manual road audits miss defects until{" "}
                    <span className="text-gradient-teal">repairs cost 5× more.</span>
                  </h2>
                  <p className="text-sm sm:text-base text-muted-foreground leading-relaxed">
                    Municipalities still rely on periodic visual inspections and citizen complaints. By the time a
                    pothole is cataloged, water intrusion has fractured the sub-base—multiplying repair budgets and
                    commuter hazard risk.
                  </p>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
                    {[
                      { label: "Vision AI", val: "YOLOv8n", desc: "Automated bounding-box surface detection" },
                      { label: "Edge IoT", val: "ESP32 + SW-420", desc: "Real-time vertical vibration & GPS lock" },
                      { label: "Live Sync", val: "< 15 sec", desc: "ThingSpeak telemetry to GIS dashboard" },
                    ].map((stat) => (
                      <div key={stat.label} className="p-4 rounded-xl border border-border bg-background-3">
                        <div className="text-[10px] font-mono uppercase tracking-widest text-accent mb-1">
                          {stat.label}
                        </div>
                        <div className="text-lg font-bold text-foreground">{stat.val}</div>
                        <div className="text-xs text-muted-foreground mt-1">{stat.desc}</div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="lg:col-span-5 space-y-3">
                  <div className="p-5 rounded-xl border border-danger/25 bg-danger/5">
                    <div className="text-xs font-mono uppercase tracking-wider text-danger mb-1.5">
                      Legacy Workflow
                    </div>
                    <p className="text-sm text-foreground-dim">
                      Reactive citizen tickets → weeks of unverified backlog → manual field measurement → fragmented
                      contractor spreadsheets.
                    </p>
                  </div>
                  <div className="p-5 rounded-xl border border-accent/30 bg-accent/5">
                    <div className="text-xs font-mono uppercase tracking-wider text-accent mb-1.5">
                      InfraSense AI Workflow
                    </div>
                    <p className="text-sm text-foreground-dim">
                      Continuous dual-sensor detection → automated severity &amp; ₹ cost estimation → live GIS heatmap →
                      verified repair closure &amp; commuter alerts.
                    </p>
                  </div>
                </div>
              </div>
            </section>
          )}

          {/* SLIDE 2: AIoT ARCHITECTURE */}
          {shouldShow(1) && (
            <section className="rounded-2xl border border-border bg-background-2 p-6 sm:p-8 md:p-10 shadow-2xl shadow-black/40">
              <div className="flex items-center justify-between gap-4 mb-6">
                <span className="section-label text-accent">SLIDE 02 · INTERACTIVE ARCHITECTURE</span>
                <span className="text-xs font-mono text-muted-foreground">Click any stage to inspect</span>
              </div>

              <h2 className="text-2xl sm:text-3xl font-bold tracking-tight mb-6">
                End-to-End Hardware to GIS Decision Pipeline
              </h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 mb-6">
                {PIPELINE_NODES.map((node, index) => {
                  const selected = node.id === activePipeline.id;
                  return (
                    <button
                      key={node.id}
                      onClick={() => setSelectedNode(node.id)}
                      className={`text-left p-4 rounded-xl border transition-all ${
                        selected
                          ? "border-accent bg-accent/10 shadow-lg shadow-accent/10"
                          : "border-border bg-background-3 hover:border-border-bright"
                      }`}
                    >
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-[10px] font-mono font-bold text-accent">STAGE 0{index + 1}</span>
                        <Cpu className={`w-4 h-4 ${selected ? "text-accent" : "text-muted-foreground"}`} />
                      </div>
                      <div className="font-semibold text-sm text-foreground">{node.label}</div>
                      <div className="text-xs text-muted-foreground mt-1">{node.metric}</div>
                    </button>
                  );
                })}
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 p-5 rounded-xl border border-border bg-background">
                <div className="lg:col-span-7 space-y-2">
                  <div className="text-xs font-mono uppercase tracking-widest text-accent">
                    {activePipeline.role}
                  </div>
                  <h3 className="text-xl font-bold text-foreground">{activePipeline.label}</h3>
                  <p className="text-sm text-muted-foreground leading-relaxed">{activePipeline.detail}</p>
                </div>
                <div className="lg:col-span-5">
                  <div className="text-[10px] font-mono uppercase tracking-widest text-muted-foreground mb-2">
                    Live Schema Payload
                  </div>
                  <pre className="p-3.5 rounded-lg border border-border bg-background-3 text-xs font-mono text-accent overflow-x-auto">
                    {activePipeline.sample}
                  </pre>
                </div>
              </div>
            </section>
          )}

          {/* SLIDE 3: LIVE TELEMETRY & SIMULATOR */}
          {shouldShow(2) && (
            <section className="rounded-2xl border border-border bg-background-2 p-6 sm:p-8 md:p-10 shadow-2xl shadow-black/40">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6">
                <div>
                  <span className="section-label text-accent">SLIDE 03 · LIVE API + HARDWARE TELEMETRY</span>
                  <h2 className="text-2xl sm:text-3xl font-bold tracking-tight mt-1">
                    Interactive Detection Simulator
                  </h2>
                </div>

                <button
                  onClick={() => void loadLiveTelemetry()}
                  disabled={loading}
                  className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border border-border bg-background-3 text-xs font-medium text-foreground-dim hover:border-border-bright self-start sm:self-auto"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
                  Sync Live Data
                </button>
              </div>

              {/* Action triggers */}
              <div className="flex flex-wrap gap-3 mb-6">
                <button
                  onClick={triggerSimulatedVision}
                  disabled={simulating !== null}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-accent text-accent-foreground text-xs sm:text-sm font-semibold hover:bg-accent/90 transition-colors disabled:opacity-60"
                >
                  <Camera className="w-4 h-4" />
                  {simulating === "vision" ? "Running YOLOv8..." : "Simulate YOLOv8 Detection"}
                </button>
                <button
                  onClick={triggerSimulatedSensor}
                  disabled={simulating !== null}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-amber/40 bg-amber/10 text-amber text-xs sm:text-sm font-semibold hover:bg-amber/20 transition-colors disabled:opacity-60"
                >
                  <Zap className="w-4 h-4" />
                  {simulating === "sensor" ? "Sampling ESP32..." : "Simulate ESP32 Vibration Spike"}
                </button>
                <a
                  href="/app"
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-border bg-background-3 text-foreground text-xs sm:text-sm font-semibold hover:border-border-bright transition-colors"
                >
                  Inspect on Live Map
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>

              {simMessage && (
                <div className="mb-6 p-3.5 rounded-xl border border-accent/40 bg-accent/10 text-sm text-accent flex items-center gap-2.5">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>{simMessage}</span>
                </div>
              )}

              {/* Live KPI Grid */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-6">
                <div className="p-4 rounded-xl border border-border bg-background-3">
                  <div className="text-xs text-muted-foreground">Road Health Index</div>
                  <div className="text-2xl sm:text-3xl font-bold text-accent mt-1 font-mono">
                    {analytics ? `${analytics.potholes.roadHealthIndex}/100` : "—"}
                  </div>
                </div>
                <div className="p-4 rounded-xl border border-border bg-background-3">
                  <div className="text-xs text-muted-foreground">Active Hazards</div>
                  <div className="text-2xl sm:text-3xl font-bold text-foreground mt-1 font-mono">
                    {analytics ? analytics.potholes.total : "—"}
                  </div>
                </div>
                <div className="p-4 rounded-xl border border-border bg-background-3">
                  <div className="text-xs text-muted-foreground">Repaired Segments</div>
                  <div className="text-2xl sm:text-3xl font-bold text-foreground mt-1 font-mono">
                    {analytics ? analytics.potholes.repaired : "—"}
                  </div>
                </div>
                <div className="p-4 rounded-xl border border-border bg-background-3">
                  <div className="text-xs text-muted-foreground">Sensor Readings</div>
                  <div className="text-2xl sm:text-3xl font-bold text-amber mt-1 font-mono">
                    {analytics ? analytics.sensors.totalReadings : "—"}
                  </div>
                </div>
              </div>

              {/* Recent Detections Table */}
              <div className="rounded-xl border border-border bg-background overflow-hidden">
                <div className="px-4 py-3 border-b border-border flex items-center justify-between">
                  <span className="text-xs font-mono uppercase tracking-wider text-muted-foreground">
                    Live Detection Feed
                  </span>
                  <span className="text-xs text-accent font-mono">Real-time API (/api/analytics)</span>
                </div>
                <div className="divide-y divide-border">
                  {(analytics?.potholes.recentDetections || []).slice(0, 5).map((item) => (
                    <div
                      key={item.id}
                      className="px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-sm"
                    >
                      <div className="flex items-start sm:items-center gap-3">
                        <MapPin className="w-4 h-4 text-accent shrink-0 mt-0.5 sm:mt-0" />
                        <div>
                          <div className="font-medium text-foreground">
                            {item.road_name || `${item.lat.toFixed(4)}, ${item.lng.toFixed(4)}`}
                          </div>
                          <div className="text-xs text-muted-foreground font-mono">
                            #{item.id} · {item.source} · conf {(item.confidence * 100).toFixed(0)}% · est. ₹
                            {item.cost || 0}
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 self-end sm:self-auto">
                        <span
                          className={`text-[10px] font-mono uppercase px-2 py-0.5 rounded border ${severityBadge(
                            item.severity
                          )}`}
                        >
                          {item.severity}
                        </span>
                        <span className="text-[10px] font-mono uppercase px-2 py-0.5 rounded border border-border text-muted-foreground">
                          {item.status}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </section>
          )}

          {/* SLIDE 4: MULTI-ROLE PLATFORM */}
          {shouldShow(3) && (
            <section className="rounded-2xl border border-border bg-background-2 p-6 sm:p-8 md:p-10 shadow-2xl shadow-black/40">
              <div className="flex items-center justify-between gap-4 mb-6">
                <span className="section-label text-accent">SLIDE 04 · MULTI-ROLE OPERATIONS</span>
                <span className="text-xs font-mono text-muted-foreground">Jurisdiction-aware RBAC</span>
              </div>

              <h2 className="text-2xl sm:text-3xl font-bold tracking-tight mb-6">
                Tailored Interfaces for Engineers, Officials &amp; Citizens
              </h2>

              <div className="flex flex-wrap gap-2 mb-6">
                {[
                  { id: "admin", label: "Official Municipal Admin", icon: Shield },
                  { id: "citizen", label: "Citizen Safety View", icon: Users },
                  { id: "superadmin", label: "SuperAdmin Governance", icon: Layers },
                ].map((tab) => {
                  const Icon = tab.icon;
                  const active = activeRole === tab.id;
                  return (
                    <button
                      key={tab.id}
                      onClick={() => setActiveRole(tab.id as "admin" | "citizen" | "superadmin")}
                      className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg border text-xs sm:text-sm font-semibold transition-all ${
                        active
                          ? "border-accent bg-accent/10 text-accent"
                          : "border-border bg-background-3 text-muted-foreground hover:text-foreground"
                      }`}
                    >
                      <Icon className="w-4 h-4" />
                      {tab.label}
                    </button>
                  );
                })}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {activeRole === "admin" &&
                  [
                    {
                      title: "Severity-Coded GIS & Heatmaps",
                      desc: "Track cluster density across district roads with instant Google Maps + Leaflet overlays.",
                      icon: MapPin,
                    },
                    {
                      title: "Repair Lifecycle Management",
                      desc: "Transition hazards from Detected → Confirmed → In Repair → Repaired with crew notes.",
                      icon: Activity,
                    },
                    {
                      title: "Automated PDF & Cost Reports",
                      desc: "Export daily, monthly, and yearly road condition audits with volumetric INR cost estimates.",
                      icon: Sparkles,
                    },
                  ].map((card) => (
                    <div key={card.title} className="p-5 rounded-xl border border-border bg-background-3">
                      <card.icon className="w-5 h-5 text-accent mb-3" />
                      <h3 className="font-semibold text-foreground mb-1.5">{card.title}</h3>
                      <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">{card.desc}</p>
                    </div>
                  ))}

                {activeRole === "citizen" &&
                  [
                    {
                      title: "Live GPS Proximity Radar",
                      desc: "Alerts drivers via browser and ServiceWorker notifications when approaching high-risk potholes.",
                      icon: AlertTriangle,
                    },
                    {
                      title: "District-Scoped Hazard Feed",
                      desc: "Auto-locates the citizen's state and district so alerts stay hyper-local and noise-free.",
                      icon: MapPin,
                    },
                    {
                      title: "Repair Transparency",
                      desc: "Lets commuters verify when local hazards move into active maintenance or completion.",
                      icon: CheckCircle2,
                    },
                  ].map((card) => (
                    <div key={card.title} className="p-5 rounded-xl border border-border bg-background-3">
                      <card.icon className="w-5 h-5 text-accent mb-3" />
                      <h3 className="font-semibold text-foreground mb-1.5">{card.title}</h3>
                      <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">{card.desc}</p>
                    </div>
                  ))}

                {activeRole === "superadmin" &&
                  [
                    {
                      title: "State & District Filtering",
                      desc: "Switch seamlessly across regional jurisdictions to benchmark maintenance velocity.",
                      icon: Layers,
                    },
                    {
                      title: "Official Access Approval",
                      desc: "Approve or reject district administrator signups from a dedicated Access Control panel.",
                      icon: Shield,
                    },
                    {
                      title: "NextGen Verification API",
                      desc: "Monitor multi-sensor fusion shadow logs and federated anonymized ML dataset buffers.",
                      icon: Cpu,
                    },
                  ].map((card) => (
                    <div key={card.title} className="p-5 rounded-xl border border-border bg-background-3">
                      <card.icon className="w-5 h-5 text-accent mb-3" />
                      <h3 className="font-semibold text-foreground mb-1.5">{card.title}</h3>
                      <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">{card.desc}</p>
                    </div>
                  ))}
              </div>
            </section>
          )}

          {/* SLIDE 5: FIELD VALIDATION & DEPLOYMENT */}
          {shouldShow(4) && (
            <section className="rounded-2xl border border-border bg-background-2 p-6 sm:p-8 md:p-10 shadow-2xl shadow-black/40">
              <div className="flex items-center justify-between gap-4 mb-6">
                <span className="section-label text-accent">SLIDE 05 · FIELD VALIDATION & LAUNCH</span>
                <span className="text-xs font-mono text-muted-foreground">Tirunelveli · GCE Prototype</span>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
                <div className="lg:col-span-7 space-y-4">
                  <h2 className="text-2xl sm:text-3xl font-bold tracking-tight">
                    Ready for Live Municipal Pilot Deployment
                  </h2>
                  <p className="text-sm sm:text-base text-muted-foreground leading-relaxed">
                    Field-tested across Tirunelveli and Kanniyakumari road corridors using ESP32 vibration hardware,
                    live ThingSpeak telemetry, and YOLOv8 visual confirmation.
                  </p>
                  <div className="flex flex-wrap gap-3 pt-2">
                    <a
                      href="/app"
                      className="inline-flex items-center gap-2 px-5 py-3 rounded-lg bg-accent text-accent-foreground text-sm font-semibold hover:bg-accent/90 transition-colors"
                    >
                      Open Live Dashboard (/app)
                      <ExternalLink className="w-4 h-4" />
                    </a>
                    <Link
                      href="/road-intelligence"
                      className="inline-flex items-center gap-2 px-5 py-3 rounded-lg border border-border bg-background-3 text-foreground text-sm font-semibold hover:border-border-bright transition-colors"
                    >
                      Road Intelligence Overview
                    </Link>
                    <Link
                      href="/contact"
                      className="inline-flex items-center gap-2 px-5 py-3 rounded-lg border border-border bg-background-3 text-foreground text-sm font-semibold hover:border-border-bright transition-colors"
                    >
                      Partner With Us
                    </Link>
                  </div>
                </div>

                <div className="lg:col-span-5 grid grid-cols-2 gap-3">
                  {[
                    { k: "Domain", v: "infrasenseai.online" },
                    { k: "Hardware", v: "ESP32 + SW-420" },
                    { k: "Vision AI", v: "YOLOv8 FastAPI" },
                    { k: "Telemetry", v: "ThingSpeak + REST" },
                  ].map((item) => (
                    <div key={item.k} className="p-4 rounded-xl border border-border bg-background-3">
                      <div className="text-[10px] font-mono uppercase tracking-widest text-muted-foreground">
                        {item.k}
                      </div>
                      <div className="text-sm font-semibold text-foreground mt-1 break-all">{item.v}</div>
                    </div>
                  ))}
                </div>
              </div>
            </section>
          )}
        </div>

        {/* Bottom Deck Controls */}
        {viewMode === "deck" && (
          <div className="mt-6 flex items-center justify-between gap-4 pt-4 border-t border-border">
            <button
              onClick={() => setActiveSlide((s) => Math.max(0, s - 1))}
              disabled={activeSlide === 0}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-border bg-background-2 text-xs sm:text-sm font-medium text-foreground disabled:opacity-40 hover:border-border-bright transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
              Previous
            </button>

            <div className="flex items-center gap-2">
              {SLIDES.map((s, idx) => (
                <button
                  key={s.id}
                  onClick={() => setActiveSlide(idx)}
                  aria-label={`Go to slide ${idx + 1}`}
                  className={`h-2 rounded-full transition-all ${
                    activeSlide === idx ? "w-7 bg-accent" : "w-2 bg-border-bright hover:bg-muted-foreground"
                  }`}
                />
              ))}
            </div>

            <button
              onClick={() => setActiveSlide((s) => Math.min(SLIDES.length - 1, s + 1))}
              disabled={activeSlide === SLIDES.length - 1}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-accent text-accent-foreground text-xs sm:text-sm font-semibold disabled:opacity-40 hover:bg-accent/90 transition-colors"
            >
              Next
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

export type Severity = "low" | "medium" | "high" | "critical";
export type PotholeStatus = "detected" | "confirmed" | "in_repair" | "repaired";
export type PotholeSource = "ai_camera" | "esp32_sensor" | "manual";

export interface PotholeRecord {
  id: number;
  lat: number;
  lng: number;
  severity: Severity;
  source: PotholeSource;
  image_url: string | null;
  description: string | null;
  status: PotholeStatus;
  detected_at: string;
  repaired_at: string | null;
  maintenance_notes: string | null;
  road_name: string | null;
  confidence: number;
  area: number;
  volume: number;
  cost: number;
  state: string | null;
  district: string | null;
  created_at: string;
  updated_at: string;
}

export interface SensorReading {
  id: number;
  device_id: string;
  vibration_level: number;
  lat: number | null;
  lng: number | null;
  timestamp: string;
  pothole_detected: number;
  created_at: string;
}

export interface AlertRecord {
  id: number;
  pothole_id: number | null;
  message: string;
  type: "detection" | "severity_change" | "repair";
  read: number;
  created_at: string;
}

export interface ThingSpeakFeed {
  created_at: string;
  entry_id: number;
  field1?: string | null;
  field2?: string | null;
  field3?: string | null;
  field4?: string | null;
  field5?: string | null;
  field6?: string | null;
}

const THINGSPEAK_CHANNEL_ID = process.env.THINGSPEAK_CHANNEL_ID || "";
const THINGSPEAK_READ_KEY = process.env.THINGSPEAK_READ_KEY || "";

function hoursAgo(h: number): string {
  return new Date(Date.now() - h * 60 * 60 * 1000).toISOString();
}

function minsAgo(m: number): string {
  return new Date(Date.now() - m * 60 * 1000).toISOString();
}

function createInitialPotholes(): PotholeRecord[] {
  const base: Array<Omit<PotholeRecord, "created_at" | "updated_at">> = [
    {
      id: 101,
      lat: 8.7139,
      lng: 77.7567,
      severity: "critical",
      source: "ai_camera",
      image_url: null,
      description: "Sample camera fixture: asphalt cavity along outer lane (seed record)",
      status: "detected",
      detected_at: hoursAgo(1.5),
      repaired_at: null,
      maintenance_notes: null,
      road_name: "Sample Arterial Corridor 01 · Stretch S02",
      confidence: 0.84,
      area: 0.44,
      volume: 0.022,
      cost: 3450,
      state: "Tamil Nadu",
      district: "Kanniyakumari",
    },
    {
      id: 102,
      lat: 8.7265,
      lng: 77.7082,
      severity: "high",
      source: "esp32_sensor",
      image_url: null,
      description: "Sample sensor event fixture: peak vertical impact (seed record)",
      status: "confirmed",
      detected_at: hoursAgo(3),
      repaired_at: null,
      maintenance_notes: "Sample fixture: scheduled for inspection review",
      road_name: "Sample Arterial Corridor 01 · Stretch S04",
      confidence: 0.81,
      area: 0.29,
      volume: 0.0145,
      cost: 2250,
      state: "Tamil Nadu",
      district: "Kanniyakumari",
    },
    {
      id: 103,
      lat: 8.7312,
      lng: 77.7045,
      severity: "medium",
      source: "ai_camera",
      image_url: null,
      description: "Sample camera fixture: edge spalling along shoulder (seed record)",
      status: "in_repair",
      detected_at: hoursAgo(6),
      repaired_at: null,
      maintenance_notes: "Sample fixture: maintenance status placeholder",
      road_name: "Sample Arterial Corridor 02 · Stretch S03",
      confidence: 0.78,
      area: 0.18,
      volume: 0.009,
      cost: 1500,
      state: "Tamil Nadu",
      district: "Kanniyakumari",
    },
    {
      id: 104,
      lat: 8.6824,
      lng: 77.7271,
      severity: "critical",
      source: "esp32_sensor",
      image_url: null,
      description: "Sample vibration event fixture (uncorroborated single-pass seed)",
      status: "detected",
      detected_at: hoursAgo(9),
      repaired_at: null,
      maintenance_notes: null,
      road_name: "Sample Feeder Stretch S06",
      confidence: 0.76,
      area: 0.52,
      volume: 0.026,
      cost: 4100,
      state: "Tamil Nadu",
      district: "Tirunelveli",
    },
    {
      id: 105,
      lat: 8.7041,
      lng: 77.7418,
      severity: "low",
      source: "manual",
      image_url: null,
      description: "Sample manual validation fixture record",
      status: "repaired",
      detected_at: hoursAgo(26),
      repaired_at: hoursAgo(4),
      maintenance_notes: "Sample fixture marked repaired",
      road_name: "Sample Bypass Stretch S01",
      confidence: 0.72,
      area: 0.11,
      volume: 0.0055,
      cost: 950,
      state: "Tamil Nadu",
      district: "Tirunelveli",
    },
    {
      id: 106,
      lat: 8.1768,
      lng: 77.4242,
      severity: "high",
      source: "esp32_sensor",
      image_url: null,
      description: "Sample culvert approach vibration fixture (synthetic sample)",
      status: "detected",
      detected_at: hoursAgo(14),
      repaired_at: null,
      maintenance_notes: null,
      road_name: "Sample Coastal Corridor S03",
      confidence: 0.80,
      area: 0.34,
      volume: 0.017,
      cost: 2700,
      state: "Tamil Nadu",
      district: "Kanniyakumari",
    },
    {
      id: 107,
      lat: 8.7192,
      lng: 77.7345,
      severity: "high",
      source: "ai_camera",
      image_url: null,
      description: "Sample bus-stop approach detection fixture (synthetic sample)",
      status: "confirmed",
      detected_at: hoursAgo(19),
      repaired_at: null,
      maintenance_notes: "Sample fixture queued for inspection",
      road_name: "Sample Transit Corridor S05",
      confidence: 0.83,
      area: 0.31,
      volume: 0.0155,
      cost: 2400,
      state: "Tamil Nadu",
      district: "Tirunelveli",
    },
    {
      id: 108,
      lat: 8.7095,
      lng: 77.7165,
      severity: "medium",
      source: "esp32_sensor",
      image_url: null,
      description: "Sample bridge deck joint spalling fixture (synthetic sample)",
      status: "repaired",
      detected_at: hoursAgo(48),
      repaired_at: hoursAgo(12),
      maintenance_notes: "Sample fixture closed",
      road_name: "Sample Bridge Approach S07",
      confidence: 0.77,
      area: 0.15,
      volume: 0.0075,
      cost: 1250,
      state: "Tamil Nadu",
      district: "Tirunelveli",
    },
  ];

  return base.map((item) => ({
    ...item,
    created_at: item.detected_at,
    updated_at: item.repaired_at || item.detected_at,
  }));
}

function createInitialSensors(): SensorReading[] {
  const readings: SensorReading[] = [];
  const devices = ["ESP32-VIB-01", "ESP32-VIB-02"];
  let id = 1;
  for (let i = 0; i < 24; i++) {
    const dev = devices[i % devices.length];
    const baseVib = i % 5 === 0 ? 84.2 : i % 3 === 0 ? 63.8 : 28.4 + (i % 7) * 4.2;
    const ts = minsAgo(i * 25);
    readings.push({
      id: id++,
      device_id: dev,
      vibration_level: Math.round(baseVib * 10) / 10,
      lat: 8.6824 + (i % 5) * 0.009,
      lng: 77.7071 + (i % 4) * 0.011,
      timestamp: ts,
      pothole_detected: baseVib > 70 ? 1 : 0,
      created_at: ts,
    });
  }
  return readings;
}

function createInitialAlerts(): AlertRecord[] {
  return [
    {
      id: 1,
      pothole_id: 101,
      message: "Sample fixture: asphalt cavity flagged on Corridor 01 Stretch S02",
      type: "detection",
      read: 0,
      created_at: hoursAgo(1.5),
    },
    {
      id: 2,
      pothole_id: 102,
      message: "Sample fixture: sensor peak impact on Corridor 01 Stretch S04",
      type: "detection",
      read: 0,
      created_at: hoursAgo(3),
    },
    {
      id: 3,
      pothole_id: 104,
      message: "Sample fixture: feeder Stretch S06 single-pass vibration event",
      type: "detection",
      read: 0,
      created_at: hoursAgo(9),
    },
    {
      id: 4,
      pothole_id: 105,
      message: "Sample fixture: Stretch S01 marked repaired",
      type: "repair",
      read: 1,
      created_at: hoursAgo(4),
    },
  ];
}

interface TelemetryStoreState {
  potholes: PotholeRecord[];
  sensors: SensorReading[];
  alerts: AlertRecord[];
  nextPotholeId: number;
  nextSensorId: number;
  nextAlertId: number;
  lastThingSpeakFetch: number;
  lastThingSpeakEntryId: number;
  cachedThingSpeakFeeds: ThingSpeakFeed[];
}

const globalForStore = globalThis as unknown as {
  __infrasenseTelemetryStore?: TelemetryStoreState;
};

function getState(): TelemetryStoreState {
  if (!globalForStore.__infrasenseTelemetryStore) {
    globalForStore.__infrasenseTelemetryStore = {
      potholes: createInitialPotholes(),
      sensors: createInitialSensors(),
      alerts: createInitialAlerts(),
      nextPotholeId: 200,
      nextSensorId: 200,
      nextAlertId: 50,
      lastThingSpeakFetch: 0,
      lastThingSpeakEntryId: 0,
      cachedThingSpeakFeeds: [],
    };
  }
  return globalForStore.__infrasenseTelemetryStore;
}

export async function syncThingSpeak(results = 15): Promise<{
  channel?: Record<string, unknown>;
  feeds: ThingSpeakFeed[];
}> {
  if (!THINGSPEAK_CHANNEL_ID) {
    return { feeds: [] };
  }
  const state = getState();
  const now = Date.now();

  if (now - state.lastThingSpeakFetch < 15000 && state.cachedThingSpeakFeeds.length > 0) {
    return { feeds: state.cachedThingSpeakFeeds.slice(-results) };
  }

  const refresh = async () => {
    try {
      const keyQuery = THINGSPEAK_READ_KEY ? `api_key=${encodeURIComponent(THINGSPEAK_READ_KEY)}&` : "";
      const url = `https://api.thingspeak.com/channels/${THINGSPEAK_CHANNEL_ID}/feeds.json?${keyQuery}results=${Math.max(results, 15)}`;
      const res = await fetch(url, { next: { revalidate: 0 }, signal: AbortSignal.timeout(1500) });
      if (!res.ok) return;
      const payload = (await res.json()) as {
        channel?: Record<string, unknown>;
        feeds?: ThingSpeakFeed[];
      };

      const feeds = Array.isArray(payload.feeds) ? payload.feeds : [];
      state.lastThingSpeakFetch = Date.now();
      state.cachedThingSpeakFeeds = feeds;

      for (const entry of feeds) {
        if (!entry.entry_id || entry.entry_id <= state.lastThingSpeakEntryId) continue;
        state.lastThingSpeakEntryId = entry.entry_id;

        const f1 = parseFloat(entry.field1 || "0") || 0;
        const detected = parseInt(entry.field2 || "0", 10) === 1;
        const lat = parseFloat(entry.field5 || "0") || 0;
        const lng = parseFloat(entry.field6 || "0") || 0;

        if (f1 > 1.0) {
          state.sensors.unshift({
            id: state.nextSensorId++,
            device_id: "ESP32-VIB-01",
            vibration_level: Math.min(Math.round(f1 * 10) / 10, 4095),
            lat: lat !== 0 ? lat : null,
            lng: lng !== 0 ? lng : null,
            timestamp: entry.created_at || new Date().toISOString(),
            pothole_detected: detected ? 1 : 0,
            created_at: entry.created_at || new Date().toISOString(),
          });
          state.sensors = state.sensors.slice(0, 120);
        }
      }
    } catch {
      // Keep cached telemetry on timeout/network errors
    }
  };

  if (state.cachedThingSpeakFeeds.length > 0) {
    void refresh();
    return { feeds: state.cachedThingSpeakFeeds.slice(-results) };
  }

  await refresh();
  return { feeds: state.cachedThingSpeakFeeds.slice(-results) };
}

export async function getLastThingSpeakEntry(): Promise<ThingSpeakFeed | null> {
  if (!THINGSPEAK_CHANNEL_ID) return null;
  const { feeds } = await syncThingSpeak(10);
  if (feeds.length > 0) return feeds[feeds.length - 1];
  try {
    const keyQuery = THINGSPEAK_READ_KEY ? `?api_key=${encodeURIComponent(THINGSPEAK_READ_KEY)}` : "";
    const url = `https://api.thingspeak.com/channels/${THINGSPEAK_CHANNEL_ID}/feeds/last.json${keyQuery}`;
    const res = await fetch(url, { signal: AbortSignal.timeout(4000) });
    if (!res.ok) return null;
    return (await res.json()) as ThingSpeakFeed;
  } catch {
    return null;
  }
}

export function listPotholes(filters?: {
  status?: string | null;
  severity?: string | null;
  source?: string | null;
  state?: string | null;
  district?: string | null;
  limit?: number | null;
}): PotholeRecord[] {
  const store = getState();
  let items = [...store.potholes];

  if (filters?.status) items = items.filter((p) => p.status === filters.status);
  if (filters?.severity) items = items.filter((p) => p.severity === filters.severity);
  if (filters?.source) items = items.filter((p) => p.source === filters.source);
  if (filters?.state) {
    const q = filters.state.toLowerCase();
    items = items.filter((p) => (p.state || "").toLowerCase().includes(q));
  }
  if (filters?.district) {
    const q = filters.district.toLowerCase();
    items = items.filter((p) => (p.district || "").toLowerCase().includes(q));
  }

  items.sort((a, b) => new Date(b.detected_at).getTime() - new Date(a.detected_at).getTime());
  if (filters?.limit && filters.limit > 0) {
    items = items.slice(0, filters.limit);
  }
  return items;
}

export function getPotholeById(id: number): PotholeRecord | undefined {
  return getState().potholes.find((p) => p.id === id);
}

export function createPothole(input: {
  lat: number;
  lng: number;
  severity?: Severity;
  source?: PotholeSource;
  imageUrl?: string | null;
  description?: string | null;
  roadName?: string | null;
  confidence?: number;
  bboxWidth?: number;
  bboxHeight?: number;
  state?: string | null;
  district?: string | null;
}): PotholeRecord {
  const store = getState();
  const scale = 0.002;
  const depth = 0.05;
  const costPerM3 = 4000;

  let area = 0.24;
  let volume = 0.012;
  let cost = 1850;
  if (input.bboxWidth && input.bboxHeight) {
    area = input.bboxWidth * scale * (input.bboxHeight * scale);
    volume = area * depth;
    cost = Math.max(450, Math.round(volume * costPerM3));
  }

  const now = new Date().toISOString();
  const record: PotholeRecord = {
    id: store.nextPotholeId++,
    lat: Number(input.lat),
    lng: Number(input.lng),
    severity: input.severity || "medium",
    source: input.source || "manual",
    image_url: input.imageUrl || null,
    description: input.description || "Detected road surface anomaly",
    status: "detected",
    detected_at: now,
    repaired_at: null,
    maintenance_notes: null,
    road_name: input.roadName || `Corridor (${Number(input.lat).toFixed(4)}, ${Number(input.lng).toFixed(4)})`,
    confidence: input.confidence ?? 0.88,
    area: Number(area.toFixed(4)),
    volume: Number(volume.toFixed(6)),
    cost,
    state: input.state || "Tamil Nadu",
    district: input.district || "Tirunelveli",
    created_at: now,
    updated_at: now,
  };

  store.potholes.unshift(record);
  store.alerts.unshift({
    id: store.nextAlertId++,
    pothole_id: record.id,
    message: `New ${record.severity} severity pothole detected at ${record.road_name}`,
    type: "detection",
    read: 0,
    created_at: now,
  });

  return record;
}

export function updatePothole(
  id: number,
  updates: {
    status?: PotholeStatus;
    severity?: Severity;
    maintenanceNotes?: string;
    description?: string;
  }
): PotholeRecord | null {
  const store = getState();
  const idx = store.potholes.findIndex((p) => p.id === id);
  if (idx === -1) return null;

  const existing = store.potholes[idx];
  const now = new Date().toISOString();
  const nextStatus = updates.status || existing.status;

  const updated: PotholeRecord = {
    ...existing,
    status: nextStatus,
    severity: updates.severity || existing.severity,
    maintenance_notes:
      updates.maintenanceNotes !== undefined ? updates.maintenanceNotes : existing.maintenance_notes,
    description: updates.description !== undefined ? updates.description : existing.description,
    repaired_at: nextStatus === "repaired" ? now : existing.repaired_at,
    updated_at: now,
  };

  store.potholes[idx] = updated;

  if (updates.status === "repaired") {
    store.alerts.unshift({
      id: store.nextAlertId++,
      pothole_id: id,
      message: `Pothole #${id} at ${updated.road_name || `${updated.lat}, ${updated.lng}`} has been repaired`,
      type: "repair",
      read: 0,
      created_at: now,
    });
  } else if (updates.status === "in_repair") {
    store.alerts.unshift({
      id: store.nextAlertId++,
      pothole_id: id,
      message: `Repair started for pothole #${id} at ${updated.road_name || `${updated.lat}, ${updated.lng}`}`,
      type: "severity_change",
      read: 0,
      created_at: now,
    });
  }

  return updated;
}

export function deletePothole(id: number): boolean {
  const store = getState();
  const before = store.potholes.length;
  store.potholes = store.potholes.filter((p) => p.id !== id);
  return store.potholes.length < before;
}

export function createSensorReading(input: {
  deviceId: string;
  vibrationLevel: number;
  lat?: number | null;
  lng?: number | null;
  potholeDetected?: boolean;
}): SensorReading {
  const store = getState();
  const now = new Date().toISOString();
  const vib = Number(input.vibrationLevel);
  const reading: SensorReading = {
    id: store.nextSensorId++,
    device_id: input.deviceId,
    vibration_level: vib,
    lat: input.lat ?? null,
    lng: input.lng ?? null,
    timestamp: now,
    pothole_detected: input.potholeDetected ? 1 : 0,
    created_at: now,
  };
  store.sensors.unshift(reading);

  if (input.potholeDetected && input.lat && input.lng) {
    const severity: Severity = vib > 80 ? "critical" : vib > 60 ? "high" : vib > 40 ? "medium" : "low";
    createPothole({
      lat: input.lat,
      lng: input.lng,
      severity,
      source: "esp32_sensor",
      description: `Auto-detected by sensor ${input.deviceId} (vibration: ${vib.toFixed(1)})`,
      confidence: Math.min(vib / 100, 1),
    });
  }
  return reading;
}

export function listSensors(limit = 50, deviceId?: string | null): SensorReading[] {
  let rows = [...getState().sensors];
  if (deviceId) rows = rows.filter((s) => s.device_id === deviceId);
  return rows.slice(0, limit);
}

export function getVibrationTrends(hours = 24) {
  const cutoff = Date.now() - hours * 60 * 60 * 1000;
  const rows = getState().sensors.filter((s) => new Date(s.timestamp).getTime() >= cutoff);
  const buckets = new Map<string, number[]>();

  for (const r of rows) {
    const d = new Date(r.timestamp);
    const hourKey = `${d.toISOString().slice(0, 13)}:00:00`;
    const arr = buckets.get(hourKey) || [];
    arr.push(r.vibration_level);
    buckets.set(hourKey, arr);
  }

  return Array.from(buckets.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([hour, vals]) => ({
      hour,
      avg_vibration: Math.round((vals.reduce((s, v) => s + v, 0) / vals.length) * 100) / 100,
      max_vibration: Math.max(...vals),
      min_vibration: Math.min(...vals),
      readings: vals.length,
    }));
}

export function getActiveDevices() {
  const cutoff = Date.now() - 24 * 60 * 60 * 1000;
  const rows = getState().sensors.filter((s) => new Date(s.timestamp).getTime() >= cutoff);
  const grouped = new Map<string, SensorReading[]>();
  for (const r of rows) {
    const arr = grouped.get(r.device_id) || [];
    arr.push(r);
    grouped.set(r.device_id, arr);
  }
  return Array.from(grouped.entries()).map(([device_id, list]) => ({
    device_id,
    total_readings: list.length,
    last_seen: list[0]?.timestamp || new Date().toISOString(),
    avg_vibration: Math.round((list.reduce((s, x) => s + x.vibration_level, 0) / list.length) * 10) / 10,
  }));
}

export function listAlerts(limit = 50) {
  const store = getState();
  const alerts = store.alerts.slice(0, limit);
  const unreadCount = store.alerts.filter((a) => a.read === 0).length;
  return { alerts, unreadCount };
}

export function markAllAlertsRead() {
  for (const a of getState().alerts) a.read = 1;
}

export function markAlertRead(id: number) {
  const found = getState().alerts.find((a) => a.id === id);
  if (found) found.read = 1;
}

export function getAnalytics(filters?: { state?: string | null; district?: string | null }) {
  const allFiltered = listPotholes({ state: filters?.state, district: filters?.district });
  const active = allFiltered.filter((p) => p.status !== "repaired");
  const detected = allFiltered.filter((p) => p.status === "detected").length;
  const confirmed = allFiltered.filter((p) => p.status === "confirmed").length;
  const inRepair = allFiltered.filter((p) => p.status === "in_repair").length;
  const repaired = allFiltered.filter((p) => p.status === "repaired").length;

  const sevMap = new Map<Severity, number>();
  for (const p of active) {
    sevMap.set(p.severity, (sevMap.get(p.severity) || 0) + 1);
  }
  const severityCounts = Array.from(sevMap.entries()).map(([severity, count]) => ({ severity, count }));

  const todayPrefix = new Date().toISOString().slice(0, 10);
  const todayDetections = active.filter((p) => p.detected_at.startsWith(todayPrefix)).length;

  const activeWeighted = active.reduce((acc, p) => {
    const w = p.severity === "critical" ? 25 : p.severity === "high" ? 15 : p.severity === "medium" ? 8 : 3;
    return acc + w;
  }, 0);
  const totalActive = active.length;
  const repairedRatio = totalActive > 0 ? repaired / totalActive : 1;
  const severityFactor = Math.max(0, 100 - Math.min(100, (activeWeighted / Math.max(totalActive, 1)) * 10));
  const roadHealthIndex = Math.round(Math.max(0, Math.min(100, repairedRatio * 60 + severityFactor * 0.4)));

  const dayMap = new Map<string, number>();
  const sourceMap = new Map<PotholeSource, number>();
  const monthMap = new Map<string, { total: number; repaired: number }>();
  const confMap = new Map<string, number[]>();
  const riskMap = new Map<
    string,
    { road_name: string; area_lat: number; area_lng: number; pothole_count: number; risk_score: number }
  >();

  for (const p of allFiltered) {
    const day = p.detected_at.slice(0, 10);
    dayMap.set(day, (dayMap.get(day) || 0) + 1);

    sourceMap.set(p.source, (sourceMap.get(p.source) || 0) + 1);

    const month = p.detected_at.slice(0, 7);
    const mEntry = monthMap.get(month) || { total: 0, repaired: 0 };
    mEntry.total += 1;
    if (p.status === "repaired") mEntry.repaired += 1;
    monthMap.set(month, mEntry);

    if (p.confidence > 0) {
      const hr = `${p.detected_at.slice(0, 13)}:00:00`;
      const arr = confMap.get(hr) || [];
      arr.push(p.confidence);
      confMap.set(hr, arr);
    }

    if (p.status !== "repaired") {
      const areaLat = Math.round(p.lat * 1000) / 1000;
      const areaLng = Math.round(p.lng * 1000) / 1000;
      const key = `${areaLat}_${areaLng}`;
      const weight = p.severity === "critical" ? 4 : p.severity === "high" ? 3 : p.severity === "medium" ? 2 : 1;
      const existing = riskMap.get(key) || {
        road_name: p.road_name || "Road Segment",
        area_lat: areaLat,
        area_lng: areaLng,
        pothole_count: 0,
        risk_score: 0,
      };
      existing.pothole_count += 1;
      existing.risk_score += weight;
      riskMap.set(key, existing);
    }
  }

  const sensors = getState().sensors;
  const activeDevices = getActiveDevices();

  return {
    potholes: {
      total: totalActive,
      detected,
      confirmed,
      inRepair,
      repaired,
      severityCounts,
      todayDetections,
      recentDetections: allFiltered.slice(0, 10),
      roadHealthIndex,
    },
    sensors: {
      totalReadings: sensors.length,
      activeDeviceCount: activeDevices.length,
      activeDevices,
      potholeDetections: sensors.filter((s) => s.pothole_detected === 1).length,
    },
    dailyFrequency: Array.from(dayMap.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([day, count]) => ({ day, count })),
    riskAreas: Array.from(riskMap.values())
      .sort((a, b) => b.risk_score - a.risk_score)
      .slice(0, 10),
    sourceDistribution: Array.from(sourceMap.entries()).map(([source, count]) => ({ source, count })),
    monthlyTrend: Array.from(monthMap.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([month, v]) => ({ month, ...v })),
    confidenceTrends: Array.from(confMap.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([hour, vals]) => ({
        hour,
        avg_confidence: Math.round((vals.reduce((s, x) => s + x, 0) / vals.length) * 1000) / 1000,
        max_confidence: Math.max(...vals),
        min_confidence: Math.min(...vals),
        detections: vals.length,
      })),
  };
}

export function getReports(
  period: "daily" | "monthly" | "yearly",
  filters?: { state?: string | null; district?: string | null }
) {
  const items = listPotholes({ state: filters?.state, district: filters?.district });

  const summary = {
    totalDetections: items.length,
    criticalCount: items.filter((p) => p.severity === "critical").length,
    highCount: items.filter((p) => p.severity === "high").length,
    mediumCount: items.filter((p) => p.severity === "medium").length,
    lowCount: items.filter((p) => p.severity === "low").length,
    repairedCount: items.filter((p) => p.status === "repaired").length,
    totalCost: Math.round(items.reduce((s, p) => s + (p.cost || 0), 0)),
    avgConfidence:
      items.length > 0
        ? Math.round((items.reduce((s, p) => s + (p.confidence || 0), 0) / items.length) * 1000) / 1000
        : 0,
  };

  const groupedMap = new Map<
    string,
    {
      label: string;
      count: number;
      critical: number;
      high: number;
      medium: number;
      low: number;
      repaired: number;
      totalCost: number;
      confSum: number;
    }
  >();

  const roadMap = new Map<string, { road_name: string; count: number; totalCost: number }>();

  for (const p of items) {
    const label =
      period === "yearly"
        ? p.detected_at.slice(0, 4)
        : period === "monthly"
          ? p.detected_at.slice(0, 7)
          : p.detected_at.slice(0, 10);

    const g = groupedMap.get(label) || {
      label,
      count: 0,
      critical: 0,
      high: 0,
      medium: 0,
      low: 0,
      repaired: 0,
      totalCost: 0,
      confSum: 0,
    };
    g.count += 1;
    g[p.severity] += 1;
    if (p.status === "repaired") g.repaired += 1;
    g.totalCost += p.cost || 0;
    g.confSum += p.confidence || 0;
    groupedMap.set(label, g);

    if (p.road_name) {
      const r = roadMap.get(p.road_name) || { road_name: p.road_name, count: 0, totalCost: 0 };
      r.count += 1;
      r.totalCost += p.cost || 0;
      roadMap.set(p.road_name, r);
    }
  }

  return {
    period,
    summary,
    grouped: Array.from(groupedMap.values())
      .sort((a, b) => a.label.localeCompare(b.label))
      .map(({ confSum, ...rest }) => ({
        ...rest,
        avgConfidence: rest.count > 0 ? Math.round((confSum / rest.count) * 1000) / 1000 : 0,
      })),
    topRoads: Array.from(roadMap.values())
      .sort((a, b) => b.count - a.count)
      .slice(0, 10),
  };
}

export function getDbStats() {
  const store = getState();
  return {
    potholes: store.potholes.length,
    sensorData: store.sensors.length,
    alerts: store.alerts.length,
    total: store.potholes.length + store.sensors.length + store.alerts.length,
  };
}

export function clearTelemetryStore() {
  const store = getState();
  const deleted = {
    potholes: store.potholes.length,
    sensorData: store.sensors.length,
    alerts: store.alerts.length,
  };
  store.potholes = [];
  store.sensors = [];
  store.alerts = [];
  return deleted;
}

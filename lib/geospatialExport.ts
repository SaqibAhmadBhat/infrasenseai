/**
 * Self-contained geospatial & engineering export builders (GeoJSON, KML, KMZ, Engineering PDF summary).
 * Zero external server dependency; preserves coordinates, units, provenance, missing values, and sample flags.
 */

export interface ExportSegmentRecord {
  segmentId: string;
  corridorId: string;
  direction: string;
  rank: number;
  selectedInBudget: boolean;
  lengthM: number;
  widthM: number;
  widthBasis: string;
  coveragePct: number;
  passCount: number;
  referenceSiteCount: number;
  detectedCandidateCount: number;
  reviewStatus: string;
  waypoints: Array<[number, number]>; // [lon, lat]
}

export interface ExportFeatureRecord {
  id: string;
  segmentId: string;
  category: "defect" | "road_asset";
  featureType: string;
  implementationStatus: "active_class" | "annotated_example" | "road_asset_example";
  lat: number;
  lon: number;
  wheelPathCase: string | null;
  cameraScore: number | null;
  peakAccelG: number | null;
  depthMm: number | null;
  passCount: number;
  reviewStatus: string;
  sourceProvenance: string;
}

export interface SurveyExportPayload {
  title: string;
  corridorId: string;
  methodId: string;
  methodLabel: string;
  provenanceLabel: string;
  generatedAtIso: string;
  sampleDate: string;
  units: {
    length: string;
    width: string;
    acceleration: string;
    depth: string;
    coordinates: string;
  };
  segments: ExportSegmentRecord[];
  features: ExportFeatureRecord[];
}

function escapeXml(str: string): string {
  return String(str)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&apos;");
}

/** Build RFC 7946 GeoJSON FeatureCollection for selected stretches and features. */
export function buildGeoJsonExport(payload: SurveyExportPayload): Record<string, unknown> {
  const selectedIds = new Set(payload.segments.map((s) => s.segmentId));
  const features: Array<Record<string, unknown>> = [];

  for (const seg of payload.segments) {
    features.push({
      type: "Feature",
      id: seg.segmentId,
      geometry: {
        type: "LineString",
        coordinates: seg.waypoints.map(([lon, lat]) => [Number(lon.toFixed(6)), Number(lat.toFixed(6))]),
      },
      properties: {
        recordKind: "road_segment",
        segmentId: seg.segmentId,
        corridorId: seg.corridorId,
        direction: seg.direction,
        rank: seg.rank,
        selectedInBudget: seg.selectedInBudget,
        lengthM: seg.lengthM,
        sampleWidthM: seg.widthM,
        widthCalibrationBasis: seg.widthBasis,
        coveragePct: seg.coveragePct,
        passCount: seg.passCount,
        referenceSiteCount: seg.referenceSiteCount,
        detectedCandidateCount: seg.detectedCandidateCount,
        reviewStatus: seg.reviewStatus,
        provenance: payload.provenanceLabel,
        methodId: payload.methodId,
        sampleDate: payload.sampleDate,
        measuredFieldYield: null,
      },
    });
  }

  for (const feat of payload.features) {
    if (!selectedIds.has(feat.segmentId)) continue;
    features.push({
      type: "Feature",
      id: feat.id,
      geometry: {
        type: "Point",
        coordinates: [Number(feat.lon.toFixed(6)), Number(feat.lat.toFixed(6))],
      },
      properties: {
        recordKind: feat.category,
        featureId: feat.id,
        segmentId: feat.segmentId,
        featureType: feat.featureType,
        implementationStatus: feat.implementationStatus,
        wheelPathCase: feat.wheelPathCase,
        cameraScore: feat.cameraScore,
        peakAccelG: feat.peakAccelG,
        depthMm: feat.depthMm, // Explicitly null when unmeasured
        passCount: feat.passCount,
        reviewStatus: feat.reviewStatus,
        provenance: feat.sourceProvenance,
        sampleDate: payload.sampleDate,
      },
    });
  }

  return {
    type: "FeatureCollection",
    name: `${payload.corridorId}_${payload.methodId}`,
    metadata: {
      title: payload.title,
      corridorId: payload.corridorId,
      methodId: payload.methodId,
      methodLabel: payload.methodLabel,
      provenance: payload.provenanceLabel,
      sampleDate: payload.sampleDate,
      generatedAtIso: payload.generatedAtIso,
      units: payload.units,
      isSimulatedSample: true,
    },
    features,
  };
}

/** Build OGC KML 2.2 string for selected stretches and point records. */
export function buildKmlExport(payload: SurveyExportPayload): string {
  const selectedIds = new Set(payload.segments.map((s) => s.segmentId));
  const segmentPlacemarks = payload.segments
    .map((seg) => {
      const coordsText = seg.waypoints
        .map(([lon, lat]) => `${lon.toFixed(6)},${lat.toFixed(6)},0`)
        .join(" ");
      return `    <Placemark>
      <name>${escapeXml(seg.segmentId)} (Rank #${seg.rank})</name>
      <description>${escapeXml(
        `${payload.provenanceLabel} | ${seg.direction} | Length: ${seg.lengthM} m | Sample width: ${seg.widthM} m | Coverage: ${seg.coveragePct}% | Passes: ${seg.passCount} | Status: ${seg.reviewStatus}`
      )}</description>
      <ExtendedData>
        <Data name="corridorId"><value>${escapeXml(seg.corridorId)}</value></Data>
        <Data name="segmentId"><value>${escapeXml(seg.segmentId)}</value></Data>
        <Data name="methodId"><value>${escapeXml(payload.methodId)}</value></Data>
        <Data name="lengthM"><value>${seg.lengthM}</value></Data>
        <Data name="sampleWidthM"><value>${seg.widthM}</value></Data>
        <Data name="widthBasis"><value>${escapeXml(seg.widthBasis)}</value></Data>
        <Data name="coveragePct"><value>${seg.coveragePct}</value></Data>
        <Data name="passCount"><value>${seg.passCount}</value></Data>
        <Data name="reviewStatus"><value>${escapeXml(seg.reviewStatus)}</value></Data>
        <Data name="provenance"><value>${escapeXml(payload.provenanceLabel)}</value></Data>
        <Data name="sampleDate"><value>${escapeXml(payload.sampleDate)}</value></Data>
        <Data name="measuredFieldYield"><value>missing</value></Data>
      </ExtendedData>
      <LineString>
        <tessellate>1</tessellate>
        <coordinates>${coordsText}</coordinates>
      </LineString>
    </Placemark>`;
    })
    .join("\n");

  const pointPlacemarks = payload.features
    .filter((f) => selectedIds.has(f.segmentId))
    .map((f) => {
      return `    <Placemark>
      <name>${escapeXml(`${f.id}: ${f.featureType}`)}</name>
      <description>${escapeXml(
        `${f.sourceProvenance} | ${f.implementationStatus} | Passes: ${f.passCount} | Peak accel: ${
          f.peakAccelG !== null ? `${f.peakAccelG} g` : "missing"
        } | Depth: ${f.depthMm !== null ? `${f.depthMm} mm` : "unmeasured (null)"} | Status: ${f.reviewStatus}`
      )}</description>
      <ExtendedData>
        <Data name="featureId"><value>${escapeXml(f.id)}</value></Data>
        <Data name="segmentId"><value>${escapeXml(f.segmentId)}</value></Data>
        <Data name="category"><value>${escapeXml(f.category)}</value></Data>
        <Data name="featureType"><value>${escapeXml(f.featureType)}</value></Data>
        <Data name="implementationStatus"><value>${escapeXml(f.implementationStatus)}</value></Data>
        <Data name="wheelPathCase"><value>${escapeXml(f.wheelPathCase ?? "not_applicable")}</value></Data>
        <Data name="cameraScore"><value>${f.cameraScore !== null ? f.cameraScore.toFixed(2) : "missing"}</value></Data>
        <Data name="peakAccelG"><value>${f.peakAccelG !== null ? f.peakAccelG.toFixed(2) : "missing"}</value></Data>
        <Data name="depthMm"><value>${f.depthMm !== null ? String(f.depthMm) : "unmeasured"}</value></Data>
        <Data name="provenance"><value>${escapeXml(f.sourceProvenance)}</value></Data>
      </ExtendedData>
      <Point>
        <coordinates>${f.lon.toFixed(6)},${f.lat.toFixed(6)},0</coordinates>
      </Point>
    </Placemark>`;
    })
    .join("\n");

  return `<?xml version="1.0" encoding="UTF-8"?>
<kml xmlns="http://www.opengis.net/kml/2.2">
  <Document>
    <name>${escapeXml(`${payload.title} (${payload.provenanceLabel})`)}</name>
    <description>${escapeXml(
      `Method: ${payload.methodLabel} | Sample Date: ${payload.sampleDate} | Units: m, deg, g | Note: Simulated and annotated example records only.`
    )}</description>
    <Folder>
      <name>Selected Stretches (${payload.segments.length})</name>
${segmentPlacemarks}
    </Folder>
    <Folder>
      <name>Defects &amp; Roadside Assets</name>
${pointPlacemarks}
    </Folder>
  </Document>
</kml>
`;
}

// IEEE 802.3 CRC-32 table for valid standard ZIP/KMZ archives (STORE method 0)
const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[n] = c >>> 0;
  }
  return table;
})();

function crc32(bytes: Uint8Array): number {
  let c = 0xffffffff;
  for (let i = 0; i < bytes.length; i++) {
    c = CRC_TABLE[(c ^ bytes[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

/**
 * Package `doc.kml` inside a standard uncompressed PKZIP container (.kmz)
 * compatible with Google Earth, QGIS, Python zipfile, and unzip.
 */
export function buildKmzBytes(kmlText: string): Uint8Array {
  const encoder = new TextEncoder();
  const fileNameBytes = encoder.encode("doc.kml");
  const dataBytes = encoder.encode(kmlText);
  const crc = crc32(dataBytes);
  const size = dataBytes.length;

  const localHeaderSize = 30 + fileNameBytes.length;
  const centralHeaderSize = 46 + fileNameBytes.length;
  const eocdSize = 22;
  const totalSize = localHeaderSize + size + centralHeaderSize + eocdSize;

  const buf = new Uint8Array(totalSize);
  const dv = new DataView(buf.buffer);

  // Local file header
  let o = 0;
  dv.setUint32(o, 0x04034b50, true); o += 4;
  dv.setUint16(o, 20, true); o += 2; // version needed
  dv.setUint16(o, 0x0800, true); o += 2; // UTF-8 filename flag
  dv.setUint16(o, 0, true); o += 2; // compression method 0 (STORE)
  dv.setUint16(o, 0, true); o += 2; // mod time
  dv.setUint16(o, 0x5421, true); o += 2; // mod date
  dv.setUint32(o, crc, true); o += 4;
  dv.setUint32(o, size, true); o += 4;
  dv.setUint32(o, size, true); o += 4;
  dv.setUint16(o, fileNameBytes.length, true); o += 2;
  dv.setUint16(o, 0, true); o += 2; // extra len
  buf.set(fileNameBytes, o); o += fileNameBytes.length;

  // File data
  buf.set(dataBytes, o); o += size;

  // Central directory header
  const cdOffset = o;
  dv.setUint32(o, 0x02014b50, true); o += 4;
  dv.setUint16(o, 20, true); o += 2; // version made by
  dv.setUint16(o, 20, true); o += 2; // version needed
  dv.setUint16(o, 0x0800, true); o += 2; // UTF-8 flag
  dv.setUint16(o, 0, true); o += 2; // method 0
  dv.setUint16(o, 0, true); o += 2;
  dv.setUint16(o, 0x5421, true); o += 2;
  dv.setUint32(o, crc, true); o += 4;
  dv.setUint32(o, size, true); o += 4;
  dv.setUint32(o, size, true); o += 4;
  dv.setUint16(o, fileNameBytes.length, true); o += 2;
  dv.setUint16(o, 0, true); o += 2;
  dv.setUint16(o, 0, true); o += 2;
  dv.setUint16(o, 0, true); o += 2;
  dv.setUint16(o, 0, true); o += 2;
  dv.setUint32(o, 0, true); o += 4;
  dv.setUint32(o, 0, true); o += 4; // relative offset of local header
  buf.set(fileNameBytes, o); o += fileNameBytes.length;

  // End of central directory
  dv.setUint32(o, 0x06054b50, true); o += 4;
  dv.setUint16(o, 0, true); o += 2;
  dv.setUint16(o, 0, true); o += 2;
  dv.setUint16(o, 1, true); o += 2;
  dv.setUint16(o, 1, true); o += 2;
  dv.setUint32(o, centralHeaderSize, true); o += 4;
  dv.setUint32(o, cdOffset, true); o += 4;
  dv.setUint16(o, 0, true);

  return buf;
}

/** Format concise plain-text/table payload used inside browser PDF generation. */
export function buildEngineeringPdfSummaryLines(payload: SurveyExportPayload): {
  headerLines: string[];
  segmentRows: string[][];
  featureRows: string[][];
  disclaimer: string;
} {
  const selectedIds = new Set(payload.segments.map((s) => s.segmentId));
  const selectedFeatures = payload.features.filter((f) => selectedIds.has(f.segmentId));

  return {
    headerLines: [
      `Survey Package: ${payload.corridorId}  |  Source: ${payload.provenanceLabel}`,
      `Inspection Method: ${payload.methodLabel} (${payload.methodId})`,
      `Sample Date: ${payload.sampleDate}  |  Generated: ${payload.generatedAtIso}`,
      `Units: length (${payload.units.length}), width (${payload.units.width}), accel (${payload.units.acceleration}), depth (${payload.units.depth})`,
    ],
    segmentRows: payload.segments.map((seg) => [
      seg.segmentId,
      `#${seg.rank}`,
      seg.direction,
      `${seg.lengthM} m`,
      `${seg.widthM.toFixed(1)} m`,
      `${seg.coveragePct}%`,
      `${seg.passCount}`,
      `${seg.referenceSiteCount}`,
      seg.reviewStatus,
    ]),
    featureRows: selectedFeatures.slice(0, 18).map((f) => [
      f.id,
      f.segmentId,
      f.featureType,
      f.implementationStatus,
      `${f.lat.toFixed(5)}, ${f.lon.toFixed(5)}`,
      f.wheelPathCase ?? "n/a",
      f.peakAccelG !== null ? `${f.peakAccelG.toFixed(2)} g` : "missing",
      f.depthMm !== null ? `${f.depthMm} mm` : "null",
      f.sourceProvenance,
    ]),
    disclaimer:
      "Note: Records exported from the simulated corridor workbench carry explicit SIMULATED_CORRIDOR or ANNOTATED_EXAMPLE provenance. Depth (mm) is unmeasured (null); sonar and paired field yield await local road trials.",
  };
}

function pdfEscape(str: string): string {
  return String(str)
    .replace(/[^\x20-\x7E]/g, " ")
    .replaceAll("\\", "\\\\")
    .replaceAll("(", "\\(")
    .replaceAll(")", "\\)");
}

function wrapLine(text: string, maxChars: number): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let cur = "";
  for (const w of words) {
    if (!cur) {
      cur = w;
    } else if (cur.length + 1 + w.length <= maxChars) {
      cur += " " + w;
    } else {
      lines.push(cur);
      cur = w;
    }
  }
  if (cur) lines.push(cur);
  return lines;
}

/**
 * Dependency-free, lightweight PDF 1.4 engineering field report generator
 * (distinct from any presentation pitch deck; preserves units, provenance,
 * selected 100 m stretches, and missing-value disclosures).
 */
export function buildEngineeringPdfBytes(payload: SurveyExportPayload): Uint8Array {
  const summary = buildEngineeringPdfSummaryLines(payload);
  const ops: string[] = [];

  const drawText = (x: number, y: number, font: "F1" | "F2" | "F3", size: number, text: string) => {
    ops.push(`BT /${font} ${size} Tf 1 0 0 1 ${x} ${y} Tm (${pdfEscape(text)}) Tj ET`);
  };

  // Top header rule & title
  ops.push("0.08 0.72 0.65 RG 2 w 42 758 m 553 758 l S");
  drawText(42, 766, "F2", 15, "InfraSense AI - Road Survey Inspection Engineering Brief");
  drawText(42, 744, "F3", 8.5, `PROVENANCE: ${payload.provenanceLabel}  |  CORRIDOR: ${payload.corridorId}  |  METHOD: ${payload.methodId}`);

  let y = 720;
  for (const line of summary.headerLines) {
    drawText(42, y, "F1", 9, line);
    y -= 13;
  }

  // Section 1: Selected Top-3 Inspection Stretches
  y -= 10;
  ops.push(`0.82 0.85 0.90 RG 0.5 w 42 ${y + 6} m 553 ${y + 6} l S`);
  drawText(42, y - 6, "F2", 11, "1. Selected Top-3 Stretches (100 m Budget Allocation)");
  y -= 24;
  drawText(42, y, "F3", 8, "Segment         Rank  Dir  Length   Width    Coverage  Passes  RefSites  Status");
  y -= 11;
  ops.push(`0.88 0.90 0.93 RG 0.5 w 42 ${y + 6} m 553 ${y + 6} l S`);

  for (const r of summary.segmentRows) {
    const rowStr =
      `${r[0].padEnd(16)}${r[1].padEnd(6)}${r[2].padEnd(5)}${r[3].padEnd(9)}${r[4].padEnd(9)}${r[5].padEnd(10)}${r[6].padEnd(8)}${r[7].padEnd(10)}${r[8]}`;
    drawText(42, y - 2, "F3", 7.8, rowStr);
    y -= 12;
  }

  // Section 2: Defects, Wheel-Path Cases & Road Assets
  y -= 12;
  ops.push(`0.82 0.85 0.90 RG 0.5 w 42 ${y + 6} m 553 ${y + 6} l S`);
  drawText(42, y - 6, "F2", 11, "2. Defects, Wheel-Path Rules & Roadside Inventory Inside Selection");
  y -= 24;
  drawText(42, y, "F3", 7.5, "ID       Segment       Feature         Lat, Lon             WheelCase                 Peak_g    Depth   Source");
  y -= 10;

  for (const f of summary.featureRows.slice(0, 14)) {
    const rowStr = `${f[0].padEnd(9)}${f[1].padEnd(14)}${f[2].slice(0, 15).padEnd(16)}${f[4].padEnd(21)}${f[5].slice(0, 24).padEnd(26)}${f[6].padEnd(10)}${f[7].padEnd(8)}${f[8]}`;
    drawText(42, y - 2, "F3", 7.2, rowStr);
    y -= 11;
    if (y < 140) break;
  }

  // Section 3: Method Limits & Data Boundaries
  y -= 12;
  ops.push(`0.82 0.85 0.90 RG 0.5 w 42 ${y + 6} m 553 ${y + 6} l S`);
  drawText(42, y - 6, "F2", 10.5, "3. Evidence Scope & Unmeasured Fields");
  y -= 20;
  const wrapped = [
    ...wrapLine(summary.disclaimer, 96),
    ...wrapLine(
      "Three-inspection yield (Repeated vision 16/20, Conventional fusion 13/20, Wheel-aware fusion 16/20) reflects synthetic corridor fixtures. Paired multi-pass road trials remain pending.",
      96
    ),
  ];
  for (const ln of wrapped) {
    drawText(42, y, "F1", 8.5, ln);
    y -= 11;
  }

  const streamContent = ops.join("\n") + "\n";
  const streamBytesLen = new TextEncoder().encode(streamContent).length;

  const objects: string[] = [
    "1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n",
    "2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n",
    "3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 4 0 R /F2 5 0 R /F3 6 0 R >> >> /Contents 7 0 R >>\nendobj\n",
    "4 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n",
    "5 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>\nendobj\n",
    "6 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Courier >>\nendobj\n",
    `7 0 obj\n<< /Length ${streamBytesLen} >>\nstream\n${streamContent}endstream\nendobj\n`,
  ];

  const encoder = new TextEncoder();
  const chunks: Uint8Array[] = [encoder.encode("%PDF-1.4\n")];
  const offsets: number[] = [0];
  let cursor = chunks[0].length;

  for (const obj of objects) {
    offsets.push(cursor);
    const bytes = encoder.encode(obj);
    chunks.push(bytes);
    cursor += bytes.length;
  }

  const xrefStart = cursor;
  let xref = `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  for (let i = 1; i <= objects.length; i++) {
    xref += `${String(offsets[i]).padStart(10, "0")} 00000 n \n`;
  }
  const trailer = `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefStart}\n%%EOF\n`;
  chunks.push(encoder.encode(xref + trailer));

  const out = new Uint8Array(chunks.reduce((s, c) => s + c.length, 0));
  let pos = 0;
  for (const c of chunks) {
    out.set(c, pos);
    pos += c.length;
  }
  return out;
}

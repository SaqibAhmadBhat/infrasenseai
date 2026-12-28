"use client";

import { useState } from "react";
import type { CorridorDataset } from "@/lib/surveyCorridors";

function lonToTileX(lon: number, zoom: number): number {
  return ((lon + 180) / 360) * Math.pow(2, zoom);
}

function latToTileY(lat: number, zoom: number): number {
  const rad = (lat * Math.PI) / 180;
  return ((1 - Math.log(Math.tan(rad) + 1 / Math.cos(rad)) / Math.PI) / 2) * Math.pow(2, zoom);
}

interface Props {
  corridor: CorridorDataset;
  selectedSegmentIds: Set<string>;
  onFallbackVector: () => void;
}

/**
 * Lightweight optional OSM tile layer using slippy-tile math with zero external JS map dependency.
 * Automatically notifies parent to switch to local SVG route map if network/tile fetches fail.
 */
export default function TileMapPreview({ corridor, selectedSegmentIds, onFallbackVector }: Props) {
  const [tileErrors, setTileErrors] = useState(0);
  const zoom = 16;

  const midWp = corridor.waypoints[Math.floor(corridor.waypoints.length / 2)];
  const centerX = lonToTileX(midWp.lon, zoom);
  const centerY = latToTileY(midWp.lat, zoom);
  const baseTileX = Math.floor(centerX) - 1;
  const baseTileY = Math.floor(centerY) - 1;

  if (tileErrors >= 3) {
    return (
      <div className="p-6 text-center space-y-3">
        <p className="text-sm font-medium text-amber">
          External street tiles unavailable in this environment — using offline vector alignment.
        </p>
        <button
          type="button"
          onClick={onFallbackVector}
          className="px-4 py-2 rounded-lg bg-accent text-accent-foreground text-xs font-semibold"
        >
          Switch to Vector Alignment Map
        </button>
      </div>
    );
  }

  // Project lat/lon into 3x2 (768x512 px) slippy canvas
  const toCanvas = (lat: number, lon: number): [number, number] => {
    const px = (lonToTileX(lon, zoom) - baseTileX) * 256;
    const py = (latToTileY(lat, zoom) - baseTileY) * 256;
    return [px, py];
  };

  return (
    <div className="relative w-full h-72 sm:h-80 rounded-xl overflow-hidden border border-border bg-background-3">
      <div className="grid grid-cols-3 w-[768px] h-[512px] absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2">
        {[0, 1].map((dy) =>
          [0, 1, 2].map((dx) => {
            const tx = baseTileX + dx;
            const ty = baseTileY + dy;
            const url = `https://tile.openstreetmap.org/${zoom}/${tx}/${ty}.png`;
            return (
              <img
                key={`${tx}-${ty}`}
                src={url}
                alt=""
                width={256}
                height={256}
                className="w-[256px] h-[256px] select-none pointer-events-none opacity-80"
                onError={() => setTileErrors((c) => c + 1)}
              />
            );
          })
        )}
      </div>

      {/* Geo-aligned overlay matching the exact tile matrix */}
      <svg
        viewBox="0 0 768 512"
        className="w-[768px] h-[512px] absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 pointer-events-none"
      >
        {corridor.segments.map((seg) => {
          const pts = seg.waypoints.map(([lon, lat]) => toCanvas(lat, lon).join(",")).join(" ");
          const selected = selectedSegmentIds.has(seg.segmentId);
          return (
            <polyline
              key={seg.segmentId}
              points={pts}
              fill="none"
              stroke={selected ? "#14b8a6" : "#64748b"}
              strokeWidth={selected ? 7 : 4}
              strokeLinecap="round"
            />
          );
        })}
        {corridor.events.map((ev) => {
          const [cx, cy] = toCanvas(ev.lat, ev.lon);
          const color =
            ev.wheelPathCase === "LIKELY_BYPASS"
              ? "#14b8a6"
              : ev.wheelPathCase === "LIKELY_CROSSING"
                ? "#ef4444"
                : "#f59e0b";
          return <circle key={ev.id} cx={cx} cy={cy} r={6} fill={color} stroke="#06080f" strokeWidth={2} />;
        })}
      </svg>

      <div className="absolute bottom-2 left-2 right-2 flex flex-wrap items-center justify-between gap-2 text-[10px] font-mono bg-background/85 backdrop-blur px-2.5 py-1.5 rounded border border-border">
        <span>© OpenStreetMap contributors · Synthetic corridor geometry</span>
        <button
          type="button"
          onClick={onFallbackVector}
          className="text-accent hover:underline font-semibold"
        >
          Back to Offline Vector Map
        </button>
      </div>
    </div>
  );
}

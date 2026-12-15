import { NextResponse } from "next/server";
import { syncThingSpeak } from "@/lib/roadTelemetryStore";

export const dynamic = "force-dynamic";

export async function GET() {
  await syncThingSpeak(5);
  return NextResponse.json({
    status: "ok",
    timestamp: new Date().toISOString(),
    database: "InfraSense Live Telemetry + ThingSpeak Sync",
    thingspeak: {
      channelId: process.env.THINGSPEAK_CHANNEL_ID || "3299005",
      polling: "active",
    },
  });
}

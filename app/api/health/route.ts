import { NextResponse } from "next/server";
import { syncThingSpeak } from "@/lib/roadTelemetryStore";

export const dynamic = "force-dynamic";

export async function GET() {
  const ts = await syncThingSpeak(5);
  const channelId = process.env.THINGSPEAK_CHANNEL_ID || "";
  return NextResponse.json({
    status: "ok",
    timestamp: new Date().toISOString(),
    database: "InfraSense Sample Operational Store",
    thingspeak: {
      configured: Boolean(channelId),
      channelId: channelId || null,
      feedCount: Array.isArray(ts?.feeds) ? ts.feeds.length : 0,
    },
  });
}

import { NextRequest, NextResponse } from "next/server";
import { listSensors, syncThingSpeak } from "@/lib/roadTelemetryStore";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  await syncThingSpeak(15);
  const sp = req.nextUrl.searchParams;
  const limit = parseInt(sp.get("limit") || "50", 10);
  const deviceId = sp.get("deviceId");
  const data = listSensors(limit, deviceId);
  return NextResponse.json({ success: true, count: data.length, data });
}

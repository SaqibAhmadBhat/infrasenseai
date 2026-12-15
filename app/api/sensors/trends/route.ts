import { NextRequest, NextResponse } from "next/server";
import { getVibrationTrends, syncThingSpeak } from "@/lib/roadTelemetryStore";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  await syncThingSpeak(15);
  const hours = parseInt(req.nextUrl.searchParams.get("hours") || "24", 10);
  return NextResponse.json({ success: true, data: getVibrationTrends(hours) });
}

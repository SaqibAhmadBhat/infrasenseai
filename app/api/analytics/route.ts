import { NextRequest, NextResponse } from "next/server";
import { getAnalytics, syncThingSpeak } from "@/lib/roadTelemetryStore";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  await syncThingSpeak(15);
  const sp = req.nextUrl.searchParams;
  const data = getAnalytics({
    state: sp.get("state"),
    district: sp.get("district"),
  });
  return NextResponse.json({ success: true, data });
}

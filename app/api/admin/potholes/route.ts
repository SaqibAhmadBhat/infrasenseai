import { NextRequest, NextResponse } from "next/server";
import { listPotholes, syncThingSpeak } from "@/lib/roadTelemetryStore";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  await syncThingSpeak(10);
  const sp = req.nextUrl.searchParams;
  const potholes = listPotholes({
    status: sp.get("status"),
    severity: sp.get("severity"),
  });
  return NextResponse.json({ success: true, count: potholes.length, data: potholes });
}

import { NextRequest, NextResponse } from "next/server";
import { getReports, syncThingSpeak } from "@/lib/roadTelemetryStore";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  await syncThingSpeak(10);
  const sp = req.nextUrl.searchParams;
  const periodParam = sp.get("period");
  const period =
    periodParam === "monthly" || periodParam === "yearly" ? periodParam : "daily";
  const data = getReports(period, {
    state: sp.get("state"),
    district: sp.get("district"),
  });
  return NextResponse.json({ success: true, data });
}

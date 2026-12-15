import { NextRequest, NextResponse } from "next/server";
import { syncThingSpeak } from "@/lib/roadTelemetryStore";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const results = parseInt(req.nextUrl.searchParams.get("results") || "10", 10);
  const data = await syncThingSpeak(results);
  return NextResponse.json({ success: true, data });
}

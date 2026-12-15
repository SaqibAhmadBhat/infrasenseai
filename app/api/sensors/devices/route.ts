import { NextResponse } from "next/server";
import { getActiveDevices, syncThingSpeak } from "@/lib/roadTelemetryStore";

export const dynamic = "force-dynamic";

export async function GET() {
  await syncThingSpeak(10);
  return NextResponse.json({ success: true, data: getActiveDevices() });
}

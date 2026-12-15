import { NextResponse } from "next/server";
import { getLastThingSpeakEntry } from "@/lib/roadTelemetryStore";

export const dynamic = "force-dynamic";

export async function GET() {
  const data = await getLastThingSpeakEntry();
  return NextResponse.json({ success: true, data });
}

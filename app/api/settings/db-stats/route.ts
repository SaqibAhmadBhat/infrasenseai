import { NextResponse } from "next/server";
import { getDbStats } from "@/lib/roadTelemetryStore";

export const dynamic = "force-dynamic";

export async function GET() {
  return NextResponse.json({ success: true, data: getDbStats() });
}

import { NextResponse } from "next/server";
import { markAllAlertsRead } from "@/lib/roadTelemetryStore";

export async function POST() {
  markAllAlertsRead();
  return NextResponse.json({ success: true, message: "All alerts marked as read" });
}

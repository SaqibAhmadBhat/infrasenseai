import { NextResponse } from "next/server";
import { clearTelemetryStore } from "@/lib/roadTelemetryStore";

export async function DELETE() {
  const deleted = clearTelemetryStore();
  return NextResponse.json({ success: true, deleted });
}

import { NextRequest, NextResponse } from "next/server";
import { clearTelemetryStore } from "@/lib/roadTelemetryStore";
import { isAuthorizedForWrite } from "@/lib/serverAuth";

export async function DELETE(req: NextRequest) {
  if (!isAuthorizedForWrite(req)) {
    return NextResponse.json(
      { error: "Unauthorized: read-only demo sessions cannot clear operational telemetry." },
      { status: 401 }
    );
  }
  const deleted = clearTelemetryStore();
  return NextResponse.json({ success: true, deleted });
}

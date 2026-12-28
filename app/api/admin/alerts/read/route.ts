import { NextRequest, NextResponse } from "next/server";
import { markAllAlertsRead } from "@/lib/roadTelemetryStore";
import { isAuthorizedForWrite } from "@/lib/serverAuth";

export async function POST(req: NextRequest) {
  if (!isAuthorizedForWrite(req)) {
    return NextResponse.json({ error: "Unauthorized: read-only demo session." }, { status: 401 });
  }
  markAllAlertsRead();
  return NextResponse.json({ success: true, message: "All alerts marked as read" });
}

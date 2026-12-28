import { NextRequest, NextResponse } from "next/server";
import { markAlertRead } from "@/lib/roadTelemetryStore";
import { isAuthorizedForWrite } from "@/lib/serverAuth";

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  if (!isAuthorizedForWrite(req)) {
    return NextResponse.json({ error: "Unauthorized: read-only demo session." }, { status: 401 });
  }
  const { id } = await params;
  markAlertRead(Number(id));
  return NextResponse.json({ success: true });
}

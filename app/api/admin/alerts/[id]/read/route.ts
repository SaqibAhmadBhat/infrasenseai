import { NextRequest, NextResponse } from "next/server";
import { markAlertRead } from "@/lib/roadTelemetryStore";

export async function POST(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  markAlertRead(Number(id));
  return NextResponse.json({ success: true });
}

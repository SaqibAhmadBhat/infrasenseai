import { NextRequest, NextResponse } from "next/server";
import { listAlerts } from "@/lib/roadTelemetryStore";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const limit = parseInt(req.nextUrl.searchParams.get("limit") || "50", 10);
  const { alerts, unreadCount } = listAlerts(limit);
  return NextResponse.json({ success: true, unreadCount, data: alerts });
}

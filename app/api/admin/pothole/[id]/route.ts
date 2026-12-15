import { NextRequest, NextResponse } from "next/server";
import { updatePothole } from "@/lib/roadTelemetryStore";

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const body = await req.json();
  const updated = updatePothole(Number(id), {
    status: body.status,
    severity: body.severity,
    maintenanceNotes: body.maintenanceNotes,
  });
  if (!updated) return NextResponse.json({ error: "Pothole not found" }, { status: 404 });
  return NextResponse.json({ success: true, data: updated });
}

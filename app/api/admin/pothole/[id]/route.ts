import { NextRequest, NextResponse } from "next/server";
import { updatePothole } from "@/lib/roadTelemetryStore";
import { isAuthorizedForWrite } from "@/lib/serverAuth";

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  if (!isAuthorizedForWrite(req)) {
    return NextResponse.json(
      { error: "Unauthorized: read-only demo sessions cannot modify administrative repair status." },
      { status: 401 }
    );
  }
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

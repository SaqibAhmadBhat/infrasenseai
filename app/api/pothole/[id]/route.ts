import { NextRequest, NextResponse } from "next/server";
import { deletePothole, getPotholeById, updatePothole } from "@/lib/roadTelemetryStore";
import { isAuthorizedForWrite } from "@/lib/serverAuth";

export const dynamic = "force-dynamic";

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const item = getPotholeById(Number(id));
  if (!item) return NextResponse.json({ error: "Pothole not found" }, { status: 404 });
  return NextResponse.json({ success: true, data: item });
}

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  if (!isAuthorizedForWrite(req)) {
    return NextResponse.json(
      { error: "Unauthorized: read-only demo sessions cannot modify operational records." },
      { status: 401 }
    );
  }
  const { id } = await params;
  const body = await req.json();
  const updated = updatePothole(Number(id), body);
  if (!updated) return NextResponse.json({ error: "Pothole not found" }, { status: 404 });
  return NextResponse.json({ success: true, data: updated });
}

export async function DELETE(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  if (!isAuthorizedForWrite(req)) {
    return NextResponse.json(
      { error: "Unauthorized: read-only demo sessions cannot delete operational records." },
      { status: 401 }
    );
  }
  const { id } = await params;
  const ok = deletePothole(Number(id));
  if (!ok) return NextResponse.json({ error: "Pothole not found" }, { status: 404 });
  return NextResponse.json({ success: true, message: "Pothole deleted" });
}

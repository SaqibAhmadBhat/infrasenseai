import { NextRequest, NextResponse } from "next/server";
import { createPothole } from "@/lib/roadTelemetryStore";
import { isAuthorizedForWrite } from "@/lib/serverAuth";

export async function POST(req: NextRequest) {
  if (!isAuthorizedForWrite(req)) {
    return NextResponse.json(
      { error: "Unauthorized: read-only evaluation mode cannot write operational records." },
      { status: 401 }
    );
  }
  try {
    const body = await req.json();
    if (body.lat === undefined || body.lat === null || body.lng === undefined || body.lng === null) {
      return NextResponse.json({ error: "lat and lng are required" }, { status: 400 });
    }
    const created = createPothole({
      lat: Number(body.lat),
      lng: Number(body.lng),
      severity: body.severity,
      source: body.source,
      imageUrl: body.imageUrl,
      description: body.description,
      roadName: body.roadName,
      confidence: body.confidence !== undefined ? Number(body.confidence) : undefined,
      bboxWidth: body.bboxWidth ? Number(body.bboxWidth) : undefined,
      bboxHeight: body.bboxHeight ? Number(body.bboxHeight) : undefined,
      state: body.state,
      district: body.district,
    });
    return NextResponse.json({ success: true, data: created }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: "Internal server error", message: err instanceof Error ? err.message : "Unknown error" },
      { status: 500 }
    );
  }
}

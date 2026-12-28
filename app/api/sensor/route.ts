import { NextRequest, NextResponse } from "next/server";
import { createSensorReading } from "@/lib/roadTelemetryStore";
import { isAuthorizedForWrite } from "@/lib/serverAuth";

export async function POST(req: NextRequest) {
  if (!isAuthorizedForWrite(req)) {
    return NextResponse.json(
      { error: "Unauthorized: read-only demo sessions cannot write telemetry records." },
      { status: 401 }
    );
  }
  const body = await req.json();
  if (!body.deviceId || body.vibrationLevel === undefined) {
    return NextResponse.json({ error: "deviceId and vibrationLevel are required" }, { status: 400 });
  }
  const reading = createSensorReading({
    deviceId: body.deviceId,
    vibrationLevel: Number(body.vibrationLevel),
    lat: body.lat !== undefined ? Number(body.lat) : null,
    lng: body.lng !== undefined ? Number(body.lng) : null,
    potholeDetected: Boolean(body.potholeDetected),
  });
  return NextResponse.json({ success: true, data: reading }, { status: 201 });
}

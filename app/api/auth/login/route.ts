import { NextRequest, NextResponse } from "next/server";
import {
  STAFF_COOKIE_NAME,
  createStaffSessionToken,
  isStaffAuthConfigured,
  safeEqual,
  verifyStaffSessionToken,
} from "@/lib/serverAuth";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const token = req.cookies.get(STAFF_COOKIE_NAME)?.value;
  const verified = verifyStaffSessionToken(token);
  return NextResponse.json({
    authenticated: Boolean(verified),
    staffConfigured: isStaffAuthConfigured(),
    user: verified ? { email: verified.email, role: "admin", superadmin: true, demo: false } : null,
  });
}

export async function POST(req: NextRequest) {
  if (!isStaffAuthConfigured()) {
    return NextResponse.json(
      {
        error: "Staff credentials are not configured on this server. Use Read-Only Demo access instead.",
      },
      { status: 503 }
    );
  }
  const body = await req.json().catch(() => ({}));
  const email = typeof body.email === "string" ? body.email.trim() : "";
  const password = typeof body.password === "string" ? body.password : "";

  const expectedEmail = process.env.STAFF_ADMIN_EMAIL || "";
  const expectedPassword = process.env.STAFF_ADMIN_PASSWORD || "";

  if (!email || !password || !safeEqual(email, expectedEmail) || !safeEqual(password, expectedPassword)) {
    return NextResponse.json({ error: "Invalid staff credentials." }, { status: 401 });
  }

  const token = createStaffSessionToken(expectedEmail);
  if (!token) {
    return NextResponse.json({ error: "Server session secret not configured." }, { status: 503 });
  }

  const res = NextResponse.json({
    success: true,
    user: {
      email: expectedEmail,
      username: expectedEmail.split("@")[0] || "Staff",
      role: "admin",
      superadmin: true,
      demo: false,
      state: "",
      district: "",
    },
  });
  res.cookies.set(STAFF_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 8,
  });
  return res;
}

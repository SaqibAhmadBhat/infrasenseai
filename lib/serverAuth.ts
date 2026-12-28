import crypto from "node:crypto";
import { NextRequest } from "next/server";

export const STAFF_COOKIE_NAME = "infrasense_staff_session";

function getStaffSecret(): string {
  return process.env.STAFF_SESSION_SECRET || process.env.STAFF_ADMIN_PASSWORD || "";
}

function getApiKey(): string {
  return process.env.API_KEY || "";
}

export function isStaffAuthConfigured(): boolean {
  return Boolean(process.env.STAFF_ADMIN_EMAIL && process.env.STAFF_ADMIN_PASSWORD);
}

export function safeEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a, "utf8");
  const bufB = Buffer.from(b, "utf8");
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

export function createStaffSessionToken(email: string): string | null {
  const secret = getStaffSecret();
  if (!secret) return null;
  const exp = Date.now() + 1000 * 60 * 60 * 8;
  const payload = Buffer.from(JSON.stringify({ email, role: "staff", exp })).toString("base64url");
  const sig = crypto.createHmac("sha256", secret).update(payload).digest("base64url");
  return `${payload}.${sig}`;
}

export function verifyStaffSessionToken(token: string | undefined): { email: string; role: string } | null {
  const secret = getStaffSecret();
  if (!token || !secret) return null;
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [payload, sig] = parts;
  const expectedSig = crypto.createHmac("sha256", secret).update(payload).digest("base64url");
  if (!safeEqual(sig, expectedSig)) return null;
  try {
    const parsed = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
    if (typeof parsed.exp !== "number" || parsed.exp < Date.now()) return null;
    if (parsed.role !== "staff" || typeof parsed.email !== "string") return null;
    return { email: parsed.email, role: "staff" };
  } catch {
    return null;
  }
}

export function isAuthorizedForWrite(req: NextRequest): boolean {
  const configuredKey = getApiKey();
  const headerKey = req.headers.get("x-api-key") || "";
  if (configuredKey && headerKey && safeEqual(headerKey, configuredKey)) {
    return true;
  }
  const cookieToken = req.cookies.get(STAFF_COOKIE_NAME)?.value;
  return verifyStaffSessionToken(cookieToken) !== null;
}

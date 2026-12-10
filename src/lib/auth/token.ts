import { SignJWT, jwtVerify } from "jose";
import type { AdminRoleName } from "@/lib/actions/permissions";

export const SESSION_COOKIE = "alya_office_session";
export const SESSION_SECONDS = 60 * 60 * 8;
const RENEW_WITHIN_SECONDS = 60 * 60 * 2;

export interface SessionToken {
  sub: string;
  email: string;
  role: AdminRoleName;
  exp: number;
}

function secretKey() {
  const value = process.env["AUTH_SECRET"];
  if (!value || value.length < 32) return null;
  return new TextEncoder().encode(value);
}

export function sessionCookieOptions() {
  return {
    httpOnly: true as const,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax" as const,
    path: "/",
    maxAge: SESSION_SECONDS,
  };
}

export async function signSession(input: { sub: string; email: string; role: AdminRoleName }) {
  const key = secretKey();
  if (!key) throw new Error("AUTH_SECRET is missing or shorter than 32 characters");
  return new SignJWT({ email: input.email, role: input.role })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(input.sub)
    .setIssuedAt()
    .setExpirationTime(`${SESSION_SECONDS}s`)
    .sign(key);
}

export async function readSessionToken(token: string): Promise<SessionToken | null> {
  const key = secretKey();
  if (!key) return null;
  try {
    const { payload } = await jwtVerify(token, key);
    const role = payload.role;
    if (
      payload.sub &&
      typeof payload.email === "string" &&
      (role === "AGENT" || role === "SUPERVISOR" || role === "ADMIN") &&
      typeof payload.exp === "number"
    ) {
      return { sub: payload.sub, email: payload.email, role, exp: payload.exp };
    }
    return null;
  } catch {
    return null;
  }
}

export function shouldRenew(session: SessionToken) {
  return session.exp * 1000 - Date.now() < RENEW_WITHIN_SECONDS * 1000;
}

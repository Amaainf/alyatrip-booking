import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { verifyPassword } from "@/lib/auth/password";
import { clearLoginFailures, loginBlocked, loginRetryAfter, recordLoginFailure } from "@/lib/auth/rate-limit";
import { sessionCookieOptions, signSession, SESSION_COOKIE } from "@/lib/auth/token";
import { ensureAdminUser } from "@/lib/db/ensure-admin";
import { ensureMariaDbSchema } from "@/lib/db/ensure-mariadb";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";

const BodySchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

const INVALID = "Identifiants invalides.";

function clientKey(req: Request, email: string) {
  const forwarded = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  return `${forwarded}:${email.toLowerCase()}`;
}

export async function POST(req: Request) {
  const requestId = randomUUID();
  const parsed = BodySchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, error: { httpStatus: 400, code: "INVALID_INPUT", message: INVALID, requestId } },
      { status: 400 },
    );
  }

  const email = parsed.data.email.toLowerCase();
  const key = clientKey(req, email);
  if (loginBlocked(key)) {
    const res = NextResponse.json(
      { ok: false, error: { httpStatus: 429, code: "RATE_LIMITED", message: "Trop de tentatives. Réessayez plus tard.", requestId } },
      { status: 429 },
    );
    res.headers.set("Retry-After", String(loginRetryAfter(key)));
    return res;
  }

  let user: { id: string; email: string; passwordHash: string; role: "AGENT" | "SUPERVISOR" | "ADMIN"; active: boolean } | null = null;
  try {
    await ensureMariaDbSchema();
    await ensureAdminUser();
    user = await prisma.adminUser.findUnique({ where: { email } });
  } catch {
    return NextResponse.json(
      { ok: false, error: { httpStatus: 503, code: "UNAVAILABLE", message: "Connexion indisponible.", requestId } },
      { status: 503 },
    );
  }

  const matches = user ? await verifyPassword(parsed.data.password, user.passwordHash) : false;
  if (!user || !user.active || !matches) {
    recordLoginFailure(key);
    return NextResponse.json(
      { ok: false, error: { httpStatus: 401, code: "INVALID_CREDENTIALS", message: INVALID, requestId } },
      { status: 401 },
    );
  }

  clearLoginFailures(key);
  try {
    await prisma.adminUser.update({ where: { id: user.id }, data: { lastLoginAt: new Date() } });
  } catch {
    // The session can still be issued.
  }

  const token = await signSession({ sub: user.id, email: user.email, role: user.role });
  const res = NextResponse.json({ ok: true });
  res.cookies.set(SESSION_COOKIE, token, sessionCookieOptions());
  return res;
}

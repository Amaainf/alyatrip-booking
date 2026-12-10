import { createHash } from "node:crypto";
import { NextResponse } from "next/server";
import { getNuiteeEnvironment } from "@/lib/nuitee/environment";

export type PublicBucket = "search" | "prebook" | "book";

const hits = new Map<string, number[]>();

function positiveInt(name: string, fallback: number) {
  const raw = process.env[name];
  if (!raw) return fallback;
  const value = Number(raw);
  if (!Number.isInteger(value) || value < 1) return fallback;
  return value;
}

export function publicLimitConfig(bucket: PublicBucket) {
  if (bucket === "search") {
    return {
      limit: positiveInt("RATE_LIMIT_SEARCH_MAX", 40),
      windowMs: positiveInt("RATE_LIMIT_SEARCH_WINDOW_MS", 60_000),
    };
  }
  if (bucket === "prebook") {
    return {
      limit: positiveInt("RATE_LIMIT_PREBOOK_MAX", 6),
      windowMs: positiveInt("RATE_LIMIT_PREBOOK_WINDOW_MS", 600_000),
    };
  }
  return {
    limit: positiveInt("RATE_LIMIT_BOOK_MAX", 8),
    windowMs: positiveInt("RATE_LIMIT_BOOK_WINDOW_MS", 600_000),
  };
}

/** Stable id for a caller. The raw address is not kept in the limiter map. */
export function clientRateId(req: Request) {
  const forwarded = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  const ip = forwarded || req.headers.get("x-real-ip")?.trim() || "unknown";
  return createHash("sha256").update(`alya-public-rate:${ip}`).digest("hex");
}

export function takePublicLimit(bucket: PublicBucket, id: string, now = Date.now()) {
  const { limit, windowMs } = publicLimitConfig(bucket);
  const key = `${bucket}:${id}`;
  const kept = (hits.get(key) ?? []).filter((at) => now - at < windowMs);
  if (kept.length >= limit) {
    const retryAfter = Math.max(1, Math.ceil((kept[0] + windowMs - now) / 1000));
    hits.set(key, kept);
    return { ok: false as const, limit, remaining: 0, retryAfter };
  }
  kept.push(now);
  hits.set(key, kept);
  return { ok: true as const, limit, remaining: Math.max(0, limit - kept.length), retryAfter: 0 };
}

export function resetPublicLimits() {
  hits.clear();
}

export function limitPublicRequest(req: Request, bucket: PublicBucket) {
  const result = takePublicLimit(bucket, clientRateId(req));
  if (result.ok) return null;
  const res = NextResponse.json(
    { error: "rate_limited", message: "Trop de requêtes. Réessayez plus tard." },
    { status: 429 },
  );
  res.headers.set("Retry-After", String(result.retryAfter));
  res.headers.set("X-RateLimit-Limit", String(result.limit));
  res.headers.set("X-RateLimit-Remaining", "0");
  return res;
}

/**
 * Checkout and public reads use LITEAPI_ENV only.
 * A missing or unknown value is refused. Sandbox is not a silent production fallback,
 * and production is not a silent sandbox fallback.
 */
export function serverCheckoutEnvironment():
  | { ok: true; environment: "sandbox" | "production" }
  | { ok: false; response: NextResponse } {
  const env = getNuiteeEnvironment();
  if (!env.clientEnvironment) {
    return {
      ok: false,
      response: NextResponse.json(
        {
          error: "environment_unavailable",
          message: "L'environnement fournisseur n'est pas configuré sur le serveur.",
        },
        { status: 503 },
      ),
    };
  }
  return { ok: true, environment: env.clientEnvironment };
}

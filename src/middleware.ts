import { NextResponse, type NextRequest } from "next/server";
import { readSessionToken, shouldRenew, signSession, sessionCookieOptions, SESSION_COOKIE } from "@/lib/auth/token";

/**
 * booking.alyatrip.com hosts the booking platform only.
 * The API documentation lives on docs.alyatrip.com, on its own project.
 *
 * The middleware simply makes sure the root path lands on the platform
 * and keeps the documentation routes out of this site.
 */

const PLATFORM_HOSTS = ["booking.alyatrip.com"];

/** Routes that belong to the documentation site, not the platform. */
const DOC_PREFIXES = ["/doc", "/docs", "/sdks", "/downloads", "/guides"];

function hostOf(req: NextRequest): string {
  const host = req.headers.get("host") ?? "";
  return host.split(":")[0].toLowerCase();
}

function needsSession(pathname: string) {
  return pathname.startsWith("/booking/office") || pathname.startsWith("/ops") || pathname.startsWith("/api/ops") || pathname.startsWith("/api/office");
}

export async function middleware(req: NextRequest) {
  const host = hostOf(req);
  const { pathname } = req.nextUrl;

  const isPlatform = PLATFORM_HOSTS.includes(host);

  if (isPlatform && DOC_PREFIXES.some((p) => pathname.startsWith(p))) {
    return NextResponse.redirect(new URL("https://docs.alyatrip.com/doc", req.url));
  }

  if (isPlatform && pathname === "/") {
    return NextResponse.redirect(new URL("/booking", req.url));
  }

  if (!needsSession(pathname)) return NextResponse.next();

  const token = req.cookies.get(SESSION_COOKIE)?.value;
  const session = token ? await readSessionToken(token) : null;
  if (!session) {
    if (pathname.startsWith("/api/")) {
      return NextResponse.json(
        {
          ok: false,
          error: {
            httpStatus: 401,
            code: "UNAUTHENTICATED",
            message: "Connexion requise.",
            requestId: crypto.randomUUID(),
          },
        },
        { status: 401 },
      );
    }
    const url = req.nextUrl.clone();
    url.pathname = "/login";
    url.searchParams.set("next", pathname);
    return NextResponse.redirect(url);
  }

  const res = NextResponse.next();
  if (shouldRenew(session)) {
    const renewed = await signSession({ sub: session.sub, email: session.email, role: session.role });
    res.cookies.set(SESSION_COOKIE, renewed, sessionCookieOptions());
  }
  return res;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:png|jpg|jpeg|gif|webp|svg|ico|css|js|map|txt|xml|json|mp4|webm)$).*)",
  ],
};

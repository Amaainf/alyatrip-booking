import { NextResponse, type NextRequest } from "next/server";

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

export function middleware(req: NextRequest) {
  const host = hostOf(req);
  const { pathname } = req.nextUrl;

  const isPlatform = PLATFORM_HOSTS.includes(host);
  // Unknown host (preview, localhost): serve the platform too.
  if (!isPlatform) return NextResponse.next();

  // The documentation is not served here.
  if (DOC_PREFIXES.some((p) => pathname.startsWith(p))) {
    return NextResponse.redirect(new URL("https://docs.alyatrip.com/doc", req.url));
  }

  // Root path → the platform home.
  if (pathname === "/") {
    return NextResponse.redirect(new URL("/booking", req.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:png|jpg|jpeg|gif|webp|svg|ico|css|js|map|txt|xml|json|mp4|webm)$).*)",
  ],
};

import { NextResponse } from "next/server";
import { listOffers, type TravelServiceKind } from "@/lib/travel/store";

export const runtime = "nodejs";

/**
 * Public catalogue read. It never writes: the catalogue is seeded once by
 * prisma/seed.ts and the office owns it afterwards. An unreachable database
 * returns an empty catalogue instead of a 500.
 */
export async function GET(req: Request) {
  const url = new URL(req.url);
  const service = url.searchParams.get("service") as TravelServiceKind | null;
  const featured = url.searchParams.get("featured") === "1";
  try {
    const offers = await listOffers({
      service: service === "ORGANIZED" || service === "OMRA" ? service : undefined,
      publishedOnly: true,
      featuredOnly: featured,
    });
    return NextResponse.json({ ok: true, offers });
  } catch (error) {
    return NextResponse.json(
      { ok: false, error: { message: error instanceof Error ? error.message : "Catalogue indisponible." } },
      { status: 500 },
    );
  }
}

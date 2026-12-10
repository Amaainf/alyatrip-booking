import { NextResponse } from "next/server";
import { listOffers, type TravelServiceKind } from "@/lib/travel/store";
import { seedTravelCatalogue } from "@/lib/travel/catalog-seed";
import { ensureMariaDbSchema } from "@/lib/db/ensure-mariadb";

export const runtime = "nodejs";

export async function GET(req: Request) {
  await ensureMariaDbSchema().catch(() => undefined);
  const url = new URL(req.url);
  const service = url.searchParams.get("service") as TravelServiceKind | null;
  const featured = url.searchParams.get("featured") === "1";
  try {
    await seedTravelCatalogue().catch(() => undefined);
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

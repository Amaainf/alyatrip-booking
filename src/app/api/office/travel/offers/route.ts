import { NextResponse } from "next/server";
import { z } from "zod";
import { requirePermission } from "@/lib/auth/guard";
import { createOffer, listOffers, mapOffer, type TravelServiceKind } from "@/lib/travel/store";
import { seedTravelCatalogue } from "@/lib/travel/catalog-seed";
import { slugify } from "@/lib/travel/pricing";
import { ensureMariaDbSchema } from "@/lib/db/ensure-mariadb";

export const runtime = "nodejs";

const DepartureSchema = z.object({
  departAt: z.string().min(1),
  returnAt: z.string().optional().nullable(),
  seatsTotal: z.number().int().min(1).max(500),
  label: z.string().max(80).optional().nullable(),
});

const OfferSchema = z.object({
  service: z.enum(["ORGANIZED", "OMRA"]),
  title: z.string().trim().min(3).max(160),
  slug: z.string().trim().min(2).max(80).optional(),
  destination: z.string().trim().min(2).max(80),
  country: z.string().trim().min(2).max(80),
  transport: z.enum(["FLIGHT", "BUS"]),
  carrierName: z.string().max(120).optional().nullable(),
  hotelName: z.string().max(160).optional().nullable(),
  hotelDistanceMeters: z.number().int().min(0).max(50000).optional().nullable(),
  omraCities: z.string().max(80).optional().nullable(),
  roomType: z.string().max(80).optional().nullable(),
  priceAdult: z.number().min(0),
  priceChild: z.number().min(0),
  priceInfant: z.number().min(0),
  summary: z.string().min(10).max(800),
  description: z.string().min(20).max(20000),
  itinerary: z.string().min(10).max(20000),
  included: z.string().min(5).max(10000),
  excluded: z.string().min(5).max(10000),
  conditions: z.string().min(5).max(10000),
  meals: z.string().max(1000).optional().nullable(),
  guide: z.string().max(1000).optional().nullable(),
  lodgingNote: z.string().max(2000).optional().nullable(),
  coverImage: z.string().max(2000).optional().nullable(),
  images: z.array(z.string()).optional(),
  published: z.boolean().optional(),
  featured: z.boolean().optional(),
  departures: z.array(DepartureSchema).optional(),
});

export async function GET(req: Request) {
  const auth = await requirePermission("office.read");
  if (!auth.ok) return NextResponse.json({ ok: false }, { status: auth.httpStatus });
  await ensureMariaDbSchema().catch(() => undefined);
  await seedTravelCatalogue().catch(() => undefined);
  const service = new URL(req.url).searchParams.get("service") as TravelServiceKind | null;
  const offers = await listOffers({
    service: service === "ORGANIZED" || service === "OMRA" ? service : undefined,
  });
  return NextResponse.json({ ok: true, offers });
}

export async function POST(req: Request) {
  const auth = await requirePermission("booking.create");
  if (!auth.ok) {
    return NextResponse.json({ ok: false, error: { message: "Permission refusée." } }, { status: auth.httpStatus });
  }
  const parsed = OfferSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ ok: false, error: { message: "Offre invalide." } }, { status: 400 });
  }
  const data = parsed.data;
  try {
    const row = await createOffer({
      ...data,
      slug: data.slug?.trim() || slugify(data.title),
    });
    return NextResponse.json({ ok: true, offer: mapOffer(row) });
  } catch (error) {
    return NextResponse.json(
      { ok: false, error: { message: error instanceof Error ? error.message : "Création impossible." } },
      { status: 400 },
    );
  }
}

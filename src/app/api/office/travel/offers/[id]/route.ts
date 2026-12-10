import { NextResponse } from "next/server";
import { z } from "zod";
import { requirePermission } from "@/lib/auth/guard";
import { addDeparture, getOfferById, mapOffer, updateOffer } from "@/lib/travel/store";

export const runtime = "nodejs";

const PatchSchema = z.object({
  title: z.string().trim().min(3).max(160).optional(),
  slug: z.string().trim().min(2).max(80).optional(),
  destination: z.string().trim().min(2).max(80).optional(),
  country: z.string().trim().min(2).max(80).optional(),
  transport: z.enum(["FLIGHT", "BUS"]).optional(),
  carrierName: z.string().max(120).optional().nullable(),
  hotelName: z.string().max(160).optional().nullable(),
  hotelDistanceMeters: z.number().int().min(0).max(50000).optional().nullable(),
  omraCities: z.string().max(80).optional().nullable(),
  roomType: z.string().max(80).optional().nullable(),
  priceAdult: z.number().min(0).optional(),
  priceChild: z.number().min(0).optional(),
  priceInfant: z.number().min(0).optional(),
  summary: z.string().min(10).max(800).optional(),
  description: z.string().min(20).max(20000).optional(),
  itinerary: z.string().min(10).max(20000).optional(),
  included: z.string().min(5).max(10000).optional(),
  excluded: z.string().min(5).max(10000).optional(),
  conditions: z.string().min(5).max(10000).optional(),
  meals: z.string().max(1000).optional().nullable(),
  guide: z.string().max(1000).optional().nullable(),
  lodgingNote: z.string().max(2000).optional().nullable(),
  coverImage: z.string().max(2000).optional().nullable(),
  images: z.array(z.string()).optional(),
  published: z.boolean().optional(),
  featured: z.boolean().optional(),
  departure: z
    .object({
      departAt: z.string().min(1),
      returnAt: z.string().optional().nullable(),
      seatsTotal: z.number().int().min(1).max(500),
      label: z.string().max(80).optional().nullable(),
    })
    .optional(),
});

export async function GET(_: Request, ctx: { params: Promise<{ id: string }> }) {
  const auth = await requirePermission("office.read");
  if (!auth.ok) return NextResponse.json({ ok: false }, { status: auth.httpStatus });
  const { id } = await ctx.params;
  const row = await getOfferById(id);
  const offer = mapOffer(row);
  if (!offer) return NextResponse.json({ ok: false, error: { message: "Introuvable." } }, { status: 404 });
  return NextResponse.json({ ok: true, offer });
}

export async function PATCH(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const auth = await requirePermission("booking.create");
  if (!auth.ok) {
    return NextResponse.json({ ok: false, error: { message: "Permission refusée." } }, { status: auth.httpStatus });
  }
  const { id } = await ctx.params;
  const parsed = PatchSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ ok: false, error: { message: "Mise à jour invalide." } }, { status: 400 });
  }
  try {
    const { departure, ...rest } = parsed.data;
    if (Object.keys(rest).length) await updateOffer(id, rest);
    if (departure) await addDeparture(id, departure);
    const row = await getOfferById(id);
    return NextResponse.json({ ok: true, offer: mapOffer(row) });
  } catch (error) {
    return NextResponse.json(
      { ok: false, error: { message: error instanceof Error ? error.message : "Échec." } },
      { status: 400 },
    );
  }
}

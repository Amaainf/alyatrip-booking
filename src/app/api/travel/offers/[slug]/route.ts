import { NextResponse } from "next/server";
import { getOfferBySlug, mapOffer } from "@/lib/travel/store";

export const runtime = "nodejs";

/**
 * Public read. It never writes and never bootstraps the schema: the catalogue
 * is seeded once by prisma/seed.ts and the office owns it afterwards.
 */
export async function GET(_: Request, ctx: { params: Promise<{ slug: string }> }) {
  const { slug } = await ctx.params;
  const row = await getOfferBySlug(slug).catch(() => null);
  const offer = mapOffer(row);
  if (!offer || !offer.published) {
    return NextResponse.json({ ok: false, error: { message: "Offre introuvable." } }, { status: 404 });
  }
  return NextResponse.json({ ok: true, offer });
}

import { NextResponse } from "next/server";
import { getOfferBySlug, mapOffer } from "@/lib/travel/store";
import { ensureMariaDbSchema } from "@/lib/db/ensure-mariadb";

export const runtime = "nodejs";

export async function GET(_: Request, ctx: { params: Promise<{ slug: string }> }) {
  await ensureMariaDbSchema().catch(() => undefined);
  const { slug } = await ctx.params;
  const row = await getOfferBySlug(slug);
  const offer = mapOffer(row);
  if (!offer || !offer.published) {
    return NextResponse.json({ ok: false, error: { message: "Offre introuvable." } }, { status: 404 });
  }
  return NextResponse.json({ ok: true, offer });
}

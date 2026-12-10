import type { Metadata } from "next";
import { TravelOfferDetail } from "@/components/booking/TravelOfferDetail";
import { ensureMariaDbSchema } from "@/lib/db/ensure-mariadb";
import { getOfferBySlug, mapOffer } from "@/lib/travel/store";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const offer = mapOffer(await getOfferBySlug(slug));
  return { title: offer ? `${offer.title} — AlyaTrip` : "Voyage organisé" };
}

export default async function PackageDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  await ensureMariaDbSchema().catch(() => undefined);
  const { slug } = await params;
  return <TravelOfferDetail slug={slug} />;
}

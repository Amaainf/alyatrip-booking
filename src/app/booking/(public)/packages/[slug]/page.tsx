import type { Metadata } from "next";
import { TravelOfferDetail } from "@/components/booking/TravelOfferDetail";
import { getOfferBySlug, mapOffer } from "@/lib/travel/store";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const offer = mapOffer(await getOfferBySlug(slug).catch(() => null));
  return { title: offer ? `${offer.title} — AlyaTrip` : "Voyage organisé" };
}

export default async function PackageDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  return <TravelOfferDetail slug={slug} />;
}

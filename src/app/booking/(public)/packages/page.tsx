import type { Metadata } from "next";
import { listOffers } from "@/lib/travel/store";
import { seedTravelCatalogue } from "@/lib/travel/catalog-seed";
import { ensureMariaDbSchema } from "@/lib/db/ensure-mariadb";
import { TravelOfferCard } from "@/components/booking/TravelOfferCard";

export const metadata: Metadata = {
  title: "Voyages organisés — AlyaTrip",
  description: "Offres voyage organisé en DZD : bus ou vol, dates, devis et réservation.",
};

export const dynamic = "force-dynamic";

export default async function PackagesPage() {
  await ensureMariaDbSchema().catch(() => undefined);
  await seedTravelCatalogue().catch(() => undefined);
  const offers = await listOffers({ service: "ORGANIZED", publishedOnly: true });
  return (
    <section className="bk-section">
      <p className="bk-eyebrow">Catalogue</p>
      <h1 className="bk-heading mt-3">Voyages organisés</h1>
      <p className="bk-lede">Sousse, Hammamet, Égypte, Istanbul et plus — prix DZD, transport inclus.</p>
      <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {offers.map((offer) => (
          <TravelOfferCard key={offer.id} offer={offer} />
        ))}
      </div>
    </section>
  );
}

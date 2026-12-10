import type { Metadata } from "next";
import { listOffers } from "@/lib/travel/store";
import { seedTravelCatalogue } from "@/lib/travel/catalog-seed";
import { ensureMariaDbSchema } from "@/lib/db/ensure-mariadb";
import { TravelOfferCard } from "@/components/booking/TravelOfferCard";

export const metadata: Metadata = {
  title: "Omra — AlyaTrip",
  description: "Offres Omra en DZD : hôtel, distance Haram, vol, devis et réservation.",
};

export const dynamic = "force-dynamic";

export default async function OmraPage() {
  await ensureMariaDbSchema().catch(() => undefined);
  await seedTravelCatalogue().catch(() => undefined);
  const offers = await listOffers({ service: "OMRA", publishedOnly: true });
  return (
    <section className="bk-section">
      <p className="bk-eyebrow">Catalogue</p>
      <h1 className="bk-heading mt-3">Omra</h1>
      <p className="bk-lede">Formules Eco, Confort et Premium — hôtel, distance, compagnie aérienne.</p>
      <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {offers.map((offer) => (
          <TravelOfferCard key={offer.id} offer={offer} />
        ))}
      </div>
    </section>
  );
}

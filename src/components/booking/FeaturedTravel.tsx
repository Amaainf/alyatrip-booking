import Link from "next/link";
import { ArrowRight, MapPinned, MoonStar } from "lucide-react";
import { listOffers } from "@/lib/travel/store";
import { seedTravelCatalogue } from "@/lib/travel/catalog-seed";
import { ensureMariaDbSchema } from "@/lib/db/ensure-mariadb";
import { TravelOfferCard } from "@/components/booking/TravelOfferCard";
import { TravelCarousel } from "@/components/booking/TravelCarousel";

export async function FeaturedTravel({ service }: { service: "ORGANIZED" | "OMRA" }) {
  await ensureMariaDbSchema().catch(() => undefined);
  await seedTravelCatalogue().catch(() => undefined);
  const published = await listOffers({ service, publishedOnly: true });
  const featured = published.filter((offer) => offer.featured);
  const all = featured.length ? featured : published;
  if (all.length === 0) return null;

  const isOmra = service === "OMRA";
  const title = isOmra ? "Omra" : "Voyages organisés";
  const href = isOmra ? "/booking/omra" : "/booking/packages";
  const Icon = isOmra ? MoonStar : MapPinned;
  // Omra: always 3 on one row. Voyages: carousel pool.
  const cards = isOmra ? published.slice(0, 3) : all.slice(0, 8);

  return (
    <section className={`travel-home-band ${isOmra ? "is-omra" : ""}`}>
      <div className="bk-section">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="max-w-2xl">
            <p className="bk-eyebrow inline-flex items-center gap-2">
              <Icon size={14} /> Catalogue AlyaTrip
            </p>
            <h2 className="bk-heading mt-3">{title}</h2>
            <p className="mt-2 text-[15px] leading-relaxed text-ink-500">
              {isOmra
                ? "3 formules sur une ligne : Eco, Confort, Premium — hôtel, distance, compagnie, devis et réservation."
                : "Carrousel d'offres : Sousse, Hammamet, Égypte, Istanbul, Kuala Lumpur, Antalya — boutons devis / réservation."}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link href={href} className="travel-btn-primary">
              Voir toutes les offres
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link href={href} className="travel-btn-secondary">
              Demander un devis
            </Link>
          </div>
        </div>

        {isOmra ? (
          <div className="travel-omra-row mt-8">
            {cards.map((offer, index) => (
              <div
                key={offer.id}
                className="travel-omra-item"
                style={{ animationDelay: `${index * 120}ms` }}
              >
                <TravelOfferCard offer={offer} emphasis />
              </div>
            ))}
          </div>
        ) : (
          <div className="mt-8">
            <TravelCarousel offers={cards} />
          </div>
        )}
      </div>
    </section>
  );
}

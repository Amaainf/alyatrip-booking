import { notFound } from "next/navigation";
import { Bus, Hotel, MapPin, Plane } from "lucide-react";
import { getOfferBySlug, mapOffer } from "@/lib/travel/store";
import { TravelBookingForms } from "@/components/booking/TravelBookingForms";
import { TravelGallery } from "@/components/booking/TravelGallery";
import { TravelDetailContent } from "@/components/booking/TravelDetailContent";

export async function TravelOfferDetail({ slug }: { slug: string }) {
  // A missing database is a missing offer, not a 500: the public page stays
  // navigable and the catalogue is served again once the database returns.
  const row = await getOfferBySlug(slug).catch(() => null);
  const offer = mapOffer(row);
  if (!offer || !offer.published) notFound();
  const gallery = [offer.coverImage, ...offer.images].filter(
    (src, index, all): src is string => Boolean(src) && all.indexOf(src) === index,
  );

  return (
    <div className="travel-detail-page">
      <div className="travel-detail-hero">
        <div className="bk-section !py-10">
          <p className="bk-eyebrow">
            {offer.service === "OMRA" ? "Omra" : "Voyage organisé"} · {offer.country}
          </p>
          <h1 className="bk-heading mt-3 max-w-4xl">{offer.title}</h1>
          <p className="mt-3 max-w-3xl text-[16px] leading-relaxed text-ink-600">{offer.summary}</p>
          <div className="mt-5 flex flex-wrap gap-2">
            <span className="travel-chip travel-chip-solid">
              <MapPin size={13} /> {offer.destination}
            </span>
            <span className="travel-chip travel-chip-solid">
              {offer.transport === "FLIGHT" ? <Plane size={13} /> : <Bus size={13} />}
              {offer.transport === "FLIGHT" ? "Vol" : "Bus"}
              {offer.carrierName ? ` · ${offer.carrierName}` : ""}
            </span>
            {offer.hotelName ? (
              <span className="travel-chip travel-chip-solid">
                <Hotel size={13} /> {offer.hotelName}
                {offer.hotelDistanceMeters != null ? ` · ${offer.hotelDistanceMeters} m` : ""}
              </span>
            ) : null}
            {offer.omraCities ? <span className="travel-chip travel-chip-solid">{offer.omraCities}</span> : null}
            {offer.roomType ? <span className="travel-chip travel-chip-solid">{offer.roomType}</span> : null}
          </div>
        </div>
      </div>

      <div className="bk-section !pt-6">
        <div className="grid gap-10 lg:grid-cols-[1.35fr_0.95fr]">
          <div>
            <TravelGallery title={offer.title} images={gallery} />
            <TravelDetailContent
              offer={{
                description: offer.description,
                itinerary: offer.itinerary,
                included: offer.included,
                excluded: offer.excluded,
                meals: offer.meals,
                guide: offer.guide,
                lodgingNote: offer.lodgingNote,
                conditions: offer.conditions,
                priceAdult: offer.priceAdult,
                priceChild: offer.priceChild,
                priceInfant: offer.priceInfant,
                departures: offer.departures,
              }}
            />
          </div>

          <div id="travel-book" className="lg:sticky lg:top-24 lg:self-start">
            <TravelBookingForms
              offerId={offer.id}
              priceAdult={offer.priceAdult}
              priceChild={offer.priceChild}
              priceInfant={offer.priceInfant}
              departures={offer.departures}
            />
          </div>
        </div>
      </div>
    </div>
  );
}

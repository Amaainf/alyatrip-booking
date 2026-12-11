"use client";

import { useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { TravelOfferCard, type CardOffer } from "@/components/booking/TravelOfferCard";

export function TravelCarousel({ offers }: { offers: CardOffer[] }) {
  const trackRef = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(0);
  const max = Math.max(0, offers.length - 1);

  function scrollTo(next: number) {
    const safe = Math.max(0, Math.min(max, next));
    setIndex(safe);
    const track = trackRef.current;
    const card = track?.children[safe] as HTMLElement | undefined;
    if (!track || !card) return;
    // Horizontal only — never scrollIntoView (it hijacks page scroll mid-page).
    track.scrollTo({ left: card.offsetLeft, behavior: "smooth" });
  }

  useEffect(() => {
    if (offers.length < 2) return;
    const timer = window.setInterval(() => {
      setIndex((value) => {
        const next = value >= max ? 0 : value + 1;
        const track = trackRef.current;
        const card = track?.children[next] as HTMLElement | undefined;
        if (track && card) {
          track.scrollTo({ left: card.offsetLeft, behavior: "smooth" });
        }
        return next;
      });
    }, 5200);
    return () => window.clearInterval(timer);
  }, [offers.length, max]);

  return (
    <div className="travel-carousel">
      <div className="travel-carousel-toolbar">
        <div className="travel-carousel-dots">
          {offers.map((offer, i) => (
            <button
              key={offer.slug}
              type="button"
              className={i === index ? "is-active" : ""}
              aria-label={`Offre ${i + 1}`}
              onClick={() => scrollTo(i)}
            />
          ))}
        </div>
        <div className="travel-carousel-nav">
          <button type="button" aria-label="Précédent" onClick={() => scrollTo(index - 1)}>
            <ChevronLeft size={18} />
          </button>
          <button type="button" aria-label="Suivant" onClick={() => scrollTo(index + 1)}>
            <ChevronRight size={18} />
          </button>
        </div>
      </div>
      <div ref={trackRef} className="travel-carousel-track">
        {offers.map((offer) => (
          <div key={offer.slug} className="travel-carousel-slide">
            <TravelOfferCard offer={offer} emphasis />
          </div>
        ))}
      </div>
    </div>
  );
}

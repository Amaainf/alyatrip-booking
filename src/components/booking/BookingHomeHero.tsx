"use client";

import BookingWidget from "@/components/booking/BookingWidget";
import WorldPartnersGlobe from "@/components/booking/WorldPartnersGlobe";

export default function BookingHomeHero() {
  return (
    <section className="bk-hero">
      <div className="bk-hero-content">
        <div className="bk-hero-head">
          <h1 className="bk-hero-title">Un réseau live pour hôtels et vols.</h1>
          <div className="bk-hero-globe" role="application" aria-label="Réseau partenaires. Faites glisser pour tourner.">
            <WorldPartnersGlobe backdrop />
          </div>
        </div>
        <BookingWidget />
      </div>
    </section>
  );
}

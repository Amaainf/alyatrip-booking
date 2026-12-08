"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, Star } from "lucide-react";

interface HeroHotel {
  id: string;
  name: string;
  city: string;
  country: string;
  rating: number;
  stars: number;
  main_photo: string;
  hotelDescription?: string;
}

export default function BookingHomeHero() {
  const [hotel, setHotel] = useState<HeroHotel | null>(null);

  // Pull a real 5-star property from the API for the hero image.
  useEffect(() => {
    let cancelled = false;

    async function load() {
      try {
        const res = await fetch(
          "/api/search/hotels?countryCode=IT&cityName=Rome&limit=12",
        );
        const json = await res.json();
        if (cancelled) return;

        const hotels: HeroHotel[] = json.hotels ?? [];
        // Prefer a top-rated 5-star property for the hero.
        const pick =
          hotels.find((h) => h.stars >= 5 && h.rating >= 9) ??
          hotels.find((h) => h.stars >= 5) ??
          hotels[0];
        if (pick) setHotel(pick);
      } catch {
        /* the hero falls back to a static image */
      }
    }

    load();
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <section
      className="bk-hero"
      style={
        hotel
          ? {
              backgroundImage: `url(${hotel.main_photo})`,
              backgroundSize: "cover",
              backgroundPosition: "center",
            }
          : undefined
      }
    >
      {hotel ? null : (
        <div className="bk-hero-image bg-gradient-to-br from-ink-800 via-ink-900 to-ink-950" />
      )}

      <div className="bk-hero-content">
        {hotel ? (
          <p className="mb-5 flex items-center gap-2 text-[12px] font-semibold tracking-[0.14em] text-gold-300 uppercase">
            <Star className="h-3.5 w-3.5 fill-gold-400 text-gold-400" />
            {hotel.stars}-star · {hotel.city}, {hotel.country}
          </p>
        ) : null}

        <h1 className="max-w-3xl text-[42px] leading-[1.05] font-bold tracking-tight text-white sm:text-[64px]">
          Feel at Home,
          <br />
          Wherever You Are
        </h1>

        <p className="mt-6 max-w-xl text-[17px] leading-relaxed text-ink-200">
          Hotels, flights, tours and eSIM data plans — handpicked stays and
          journeys, with live availability and instant confirmation.
        </p>

        <div className="mt-8 flex flex-wrap items-center gap-3">
          <Link href="/booking/hotels" className="bk-cta">
            Explore our hotels
            <ArrowRight className="h-4 w-4" />
          </Link>
          <Link
            href="/booking/about"
            className="inline-flex items-center gap-2 rounded-lg border border-white/25 px-5 py-2.5 text-[14px] font-semibold text-white transition hover:bg-white/10"
          >
            Our story
          </Link>
        </div>
      </div>
    </section>
  );
}

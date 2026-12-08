"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Loader2, Star } from "lucide-react";

interface Hotel {
  id: string;
  name: string;
  rating: number;
  reviewCount: number;
  stars: number;
  mainPhoto: string;
  city: string;
  country: string;
}

export default function FeaturedHotels() {
  const [hotels, setHotels] = useState<Hotel[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      try {
        const res = await fetch(
          "/api/search/hotels?countryCode=IT&cityName=Rome&limit=8",
        );
        const json = await res.json();
        if (!cancelled) setHotels(json.hotels ?? []);
      } catch {
        /* keep the section empty on failure */
      } finally {
        // Always clear the spinner: guarding this on `cancelled` leaves the
        // page stuck on a loader when the effect is torn down.
        setLoading(false);
      }
    }

    load();
    return () => {
      cancelled = true;
    };
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center gap-2 py-12 text-[14px] text-ink-400">
        <Loader2 className="h-4 w-4 animate-spin" />
        Loading properties…
      </div>
    );
  }

  if (hotels.length === 0) return null;

  return (
    <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
      {hotels.slice(0, 8).map((h) => (
        <Link
          key={h.id}
          href={`/booking/hotels/${h.id}`}
          className="bk-card group"
        >
          <div className="relative aspect-[4/3] overflow-hidden bg-ink-100">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={h.mainPhoto}
              alt={h.name}
              loading="lazy"
              className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
            />
            {h.stars ? (
              <span className="bk-badge absolute top-3 left-3 bg-ink-950/85 text-white backdrop-blur-sm">
                {h.stars}-star
              </span>
            ) : null}
          </div>
          <div className="p-4">
            <h3 className="text-[15px] font-semibold text-ink-900">{h.name}</h3>
            <p className="mt-1.5 flex items-center gap-1.5 text-[13px] text-ink-500">
              <Star className="h-3.5 w-3.5 fill-gold-400 text-gold-400" />
              {h.rating}
              <span className="text-ink-400">
                ({h.reviewCount.toLocaleString()})
              </span>
            </p>
            <p className="mt-1 truncate text-[12.5px] text-ink-400">
              {h.city}, {h.country}
            </p>
          </div>
        </Link>
      ))}
    </div>
  );
}

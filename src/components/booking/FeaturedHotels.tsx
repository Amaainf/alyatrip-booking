"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Star } from "lucide-react";
import { TravelBrandLoader } from "@/components/booking/TravelBrandLoader";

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

/** Algérie + Tunisie + Istanbul (pas Rome). */
const SOURCES = [
  { countryCode: "DZ", cityName: "Algiers", limit: 3 },
  { countryCode: "DZ", cityName: "Oran", limit: 2 },
  { countryCode: "TN", cityName: "Sousse", limit: 2 },
  { countryCode: "TN", cityName: "Hammamet", limit: 2 },
  { countryCode: "TR", cityName: "Istanbul", limit: 4 },
] as const;

function isBlockedCity(city: string) {
  const value = city.trim().toLowerCase();
  return value === "rome" || value === "roma" || /^tunis\b/.test(value);
}

async function fetchCity(countryCode: string, cityName: string, limit: number) {
  const res = await fetch(
    `/api/search/hotels?countryCode=${countryCode}&cityName=${encodeURIComponent(cityName)}&limit=${limit}`,
  );
  if (!res.ok) return [] as Hotel[];
  const json = await res.json();
  return (json.hotels ?? []) as Hotel[];
}

export default function FeaturedHotels() {
  const [hotels, setHotels] = useState<Hotel[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      try {
        const batches = await Promise.all(
          SOURCES.map((source) => fetchCity(source.countryCode, source.cityName, source.limit)),
        );
        const seen = new Set<string>();
        const merged: Hotel[] = [];
        for (const batch of batches) {
          for (const hotel of batch) {
            if (!hotel?.id || seen.has(hotel.id)) continue;
            if (isBlockedCity(hotel.city ?? "")) continue;
            seen.add(hotel.id);
            merged.push(hotel);
          }
        }
        // Prefer mix: take from each region if possible
        const algeria = merged.filter((h) => /dz|algér|alger|oran/i.test(`${h.country} ${h.city}`));
        const tunisia = merged.filter((h) => /tn|tunis|sousse|hammamet/i.test(`${h.country} ${h.city}`));
        const istanbul = merged.filter((h) => /istanbul|tr\b|turkey|türkiye/i.test(`${h.country} ${h.city}`));
        const picked = [...algeria.slice(0, 3), ...tunisia.slice(0, 2), ...istanbul.slice(0, 3)];
        const rest = merged.filter((h) => !picked.some((p) => p.id === h.id));
        const final = [...picked, ...rest].slice(0, 8);
        if (!cancelled) setHotels(final);
      } catch {
        if (!cancelled) setHotels([]);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    load();
    return () => {
      cancelled = true;
    };
  }, []);

  if (loading) {
    return (
      <TravelBrandLoader
        variant="compact"
        mode="hotels"
        title="Sélection Algérie · Tunisie · Istanbul"
        subtitle="Partenaires Booking · Agoda · Expedia + chaînes Marriott · Hilton · Accor…"
      />
    );
  }

  if (hotels.length === 0) {
    return (
      <p className="mt-8 text-[14px] text-ink-500">
        Aucun hôtel Algérie / Tunisie / Istanbul pour le moment. Réessaie dans un instant.
      </p>
    );
  }

  return (
    <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
      {hotels.map((h) => (
        <Link key={h.id} href={`/booking/hotels/${h.id}`} className="bk-card group">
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
              <span className="text-ink-400">({h.reviewCount.toLocaleString()})</span>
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

"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Loader2, MapPin, Star, Utensils } from "lucide-react";

interface Tour {
  id: string | number;
  name?: string;
  description?: string;
  price?: { amount?: number; currency?: string };
  location?: { city?: string; country?: string };
  pictures?: { url: string }[];
  rating?: number;
  reviewCount?: number;
}

/**
 * Tours and activities, straight from the Experiences API.
 */
export default function ExperiencesList() {
  const [tours, setTours] = useState<Tour[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      try {
        const res = await fetch("/api/search/experiences?limit=12");
        const json = await res.json();
        if (cancelled) return;
        if (!res.ok) {
          setError(json.message ?? "Could not load the tours");
          return;
        }
        setTours(json.tours ?? []);
      } catch {
        if (!cancelled) setError("Network error — please try again.");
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
      <div className="flex items-center gap-2 py-10 text-[14px] text-ink-400">
        <Loader2 className="h-4 w-4 animate-spin" />
        Loading tours…
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-xl border border-amber-200 bg-amber-50 px-5 py-4 text-[13.5px] text-amber-800">
        {error}
      </div>
    );
  }

  if (tours.length === 0) {
    return (
      <div className="rounded-xl border border-ink-200 bg-white px-5 py-10 text-center">
        <Utensils className="mx-auto h-6 w-6 text-ink-300" />
        <p className="mt-3 text-[15px] font-medium text-ink-800">
          No tours available in your account yet
        </p>
        <p className="mt-1.5 text-[13.5px] text-ink-500">
          The Experiences API is enabled per account — ask Nuitee to switch it
          on.
        </p>
      </div>
    );
  }

  return (
    <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
      {tours.map((t) => (
        <Link
          key={String(t.id)}
          href={`/booking/experiences/${t.id}`}
          className="bk-card group"
        >
          <div className="aspect-[4/3] overflow-hidden bg-ink-100">
            {t.pictures?.[0]?.url ? (
              /* eslint-disable-next-line @next/next/no-img-element */
              <img
                src={t.pictures[0].url}
                alt={t.name ?? ""}
                loading="lazy"
                className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
              />
            ) : (
              <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-ink-100 to-ink-200">
                <Utensils className="h-8 w-8 text-ink-300" />
              </div>
            )}
          </div>
          <div className="p-4">
            <h3 className="text-[15px] font-semibold text-ink-900">
              {t.name ?? `Tour ${t.id}`}
            </h3>
            {t.location?.city ? (
              <p className="mt-1.5 flex items-center gap-1.5 text-[13px] text-ink-500">
                <MapPin className="h-3.5 w-3.5 text-ink-400" />
                {t.location.city}
                {t.location.country ? `, ${t.location.country}` : ""}
              </p>
            ) : null}
            <div className="mt-2 flex items-center justify-between">
              {t.rating ? (
                <span className="flex items-center gap-1 text-[13px] text-ink-600">
                  <Star className="h-3.5 w-3.5 fill-gold-400 text-gold-400" />
                  {t.rating}
                </span>
              ) : (
                <span />
              )}
              {t.price?.amount ? (
                <span className="text-[15px] font-bold text-ink-950">
                  {t.price.amount} {t.price.currency}
                </span>
              ) : null}
            </div>
          </div>
        </Link>
      ))}
    </div>
  );
}

"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  Loader2,
  MapPin,
  Search,
  SlidersHorizontal,
  Star,
  Users,
} from "lucide-react";
import SearchFilters from "./SearchFilters";

interface Hotel {
  id: string;
  name: string;
  rating: number;
  reviewCount: number;
  stars: number;
  mainPhoto: string;
  address: string;
  city: string;
  country: string;
}

export default function HotelResults() {
  const params = useSearchParams();

  const [hotels, setHotels] = useState<Hotel[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [facilities, setFacilities] = useState<number[]>([]);
  const [minRating, setMinRating] = useState<number | null>(null);
  const [starRating, setStarRating] = useState<string | null>(null);
  const [showFilters, setShowFilters] = useState(false);

  const city = params.get("cityName") ?? "";
  const country = params.get("countryCode") ?? "";
  const checkin = params.get("checkin") ?? "";
  const checkout = params.get("checkout") ?? "";
  const adults = params.get("adults") ?? "2";

  // Seed the filters from the URL so a shared link keeps the selection.
  // Adjusting state during render is the React-recommended pattern.
  const urlFacilities = params.get("facilityIds");
  const urlMinRating = params.get("minRating");
  const urlStarRating = params.get("starRating");
  const seed = `${urlFacilities}|${urlMinRating}|${urlStarRating}`;
  const [lastSeed, setLastSeed] = useState(seed);

  if (seed !== lastSeed) {
    setLastSeed(seed);
    setFacilities(
      urlFacilities
        ? urlFacilities.split(",").map(Number).filter(Boolean)
        : [],
    );
    setMinRating(urlMinRating ? Number(urlMinRating) : null);
    setStarRating(urlStarRating);
  }

  useEffect(() => {
    let cancelled = false;

    async function search() {
      setLoading(true);
      setError(null);

      try {
        const q = new URLSearchParams({ limit: "24" });
        if (city) q.set("cityName", city);
        if (country) q.set("countryCode", country);
        if (minRating !== null) q.set("minRating", String(minRating));
        if (starRating) q.set("starRating", starRating);
        if (facilities.length) q.set("facilityIds", facilities.join(","));

        const res = await fetch(`/api/search/hotels?${q}`);
        const json = await res.json();

        if (cancelled) return;

        if (!res.ok) {
          setError(json.message ?? "Search failed");
          return;
        }
        setHotels(json.hotels ?? []);
      } catch {
        if (!cancelled) setError("Network error — please try again.");
      } finally {
        // Always clear the spinner: guarding this on `cancelled` leaves the
        // page stuck on a loader when the effect is torn down.
        setLoading(false);
      }
    }

    search();
    return () => {
      cancelled = true;
    };
  }, [city, country, minRating, starRating, facilities]);

  const heading = useMemo(() => {
    if (city) return `Properties in ${city}`;
    return "All properties";
  }, [city]);

  return (
    <div className="bk-section !pt-10">
      {/* Search bar */}
      <form className="flex flex-col gap-3 sm:flex-row" action="/booking/hotels">
        <label className="bk-field flex-1 sm:max-w-xs">
          <span className="bk-field-label">Destination</span>
          <input
            name="cityName"
            defaultValue={city}
            placeholder="City or hotel"
            className="bk-field-input"
          />
        </label>
        <label className="bk-field w-24">
          <span className="bk-field-label">Country</span>
          <input
            name="countryCode"
            defaultValue={country}
            placeholder="FR"
            maxLength={2}
            className="bk-field-input font-mono"
          />
        </label>
        <label className="bk-field sm:w-36">
          <span className="bk-field-label">Check-in</span>
          <input
            type="date"
            name="checkin"
            defaultValue={checkin}
            className="bk-field-input"
          />
        </label>
        <label className="bk-field sm:w-36">
          <span className="bk-field-label">Check-out</span>
          <input
            type="date"
            name="checkout"
            defaultValue={checkout}
            className="bk-field-input"
          />
        </label>
        <label className="bk-field sm:w-28">
          <span className="bk-field-label">Guests</span>
          <select name="adults" defaultValue={adults} className="bk-field-input">
            {["1", "2", "3", "4"].map((n) => (
              <option key={n} value={n}>
                {n}
              </option>
            ))}
          </select>
        </label>
        <button
          type="submit"
          className="bk-cta justify-center px-6 py-2.5 sm:self-end"
        >
          <Search className="h-4 w-4" />
          Search
        </button>
      </form>

      {/* Results + filters */}
      <div className="mt-10 grid gap-8 lg:grid-cols-[280px_1fr]">
        <div className="lg:sticky lg:top-24 lg:h-fit">
          <button
            type="button"
            onClick={() => setShowFilters((v) => !v)}
            className="mb-3 inline-flex items-center gap-2 rounded-lg border border-ink-200 bg-white px-3.5 py-2 text-[13px] font-medium text-ink-700 lg:hidden"
          >
            <SlidersHorizontal className="h-4 w-4" />
            Filters
          </button>
          <div className={showFilters ? "block" : "hidden lg:block"}>
            <SearchFilters
              value={facilities}
              onChange={setFacilities}
              minRating={minRating}
              onMinRating={setMinRating}
              starRating={starRating}
              onStarRating={setStarRating}
            />
          </div>
        </div>

        <div>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-[20px] font-bold tracking-tight text-ink-950">
              {heading}
            </h2>
            {!loading && hotels.length > 0 ? (
              <p className="text-[13px] text-ink-500">
                {hotels.length} properties found
              </p>
            ) : null}
          </div>

          {loading ? (
            <div className="mt-8 flex items-center gap-2 text-[14px] text-ink-400">
              <Loader2 className="h-4 w-4 animate-spin" />
              Searching…
            </div>
          ) : null}

          {error ? (
            <div className="mt-6 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-[13.5px] text-rose-700">
              {error}
            </div>
          ) : null}

          {!loading && !error && hotels.length === 0 ? (
            <div className="mt-6 rounded-xl border border-ink-200 bg-white px-5 py-10 text-center">
              <p className="text-[15px] font-medium text-ink-800">
                No properties match these filters
              </p>
              <p className="mt-1.5 text-[13.5px] text-ink-500">
                Try removing an amenity or widening your dates.
              </p>
            </div>
          ) : null}

          <div className="mt-6 flex flex-col gap-4">
            {hotels.map((h) => (
              <Link
                key={h.id}
                href={`/booking/hotels/${h.id}`}
                className="bk-card group flex flex-col overflow-hidden sm:flex-row"
              >
                <div className="relative aspect-[4/3] w-full shrink-0 overflow-hidden bg-ink-100 sm:aspect-auto sm:w-64">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={h.mainPhoto}
                    alt={h.name}
                    loading="lazy"
                    className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                  />
                </div>

                <div className="flex flex-1 flex-col justify-center p-5">
                  <div className="flex flex-wrap items-center gap-2">
                    {h.stars ? (
                      <span className="bk-badge bg-ink-950 text-white">
                        {h.stars}-star
                      </span>
                    ) : null}
                    <span className="flex items-center gap-1 text-[13px] text-ink-600">
                      <Star className="h-3.5 w-3.5 fill-gold-400 text-gold-400" />
                      {h.rating}
                      <span className="text-ink-400">
                        ({h.reviewCount.toLocaleString()})
                      </span>
                    </span>
                  </div>

                  <h3 className="mt-2 text-[17px] font-semibold text-ink-900">
                    {h.name}
                  </h3>

                  <p className="mt-1.5 flex items-center gap-1.5 text-[13px] text-ink-500">
                    <MapPin className="h-3.5 w-3.5 shrink-0 text-ink-400" />
                    {h.address}, {h.city}
                  </p>

                  <p className="mt-3 flex items-center gap-1.5 text-[12.5px] text-ink-400">
                    <Users className="h-3.5 w-3.5" />
                    Rooms available for your dates
                  </p>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

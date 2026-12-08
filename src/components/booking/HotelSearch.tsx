"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Search, Star, MapPin } from "lucide-react";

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

export default function HotelSearch() {
  const router = useRouter();
  const [city, setCity] = useState("Rome");
  const [country, setCountry] = useState("IT");
  const [hotels, setHotels] = useState<Hotel[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function search(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setHotels([]);

    try {
      const params = new URLSearchParams({ limit: "12" });
      if (city.trim()) params.set("cityName", city.trim());
      if (country.trim()) params.set("countryCode", country.trim());

      const res = await fetch(`/api/search/hotels?${params}`);
      const json = await res.json();

      if (!res.ok) {
        setError(json.message ?? json.error ?? "Search failed");
        return;
      }
      setHotels(json.hotels ?? []);
    } catch {
      setError("Network error — please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div>
      <form
        onSubmit={search}
        className="flex flex-col gap-3 rounded-2xl border border-ink-200 bg-white p-4 shadow-sm sm:flex-row"
      >
        <label className="flex flex-1 items-center gap-2.5 rounded-xl border border-ink-200 px-3.5 py-2.5 focus-within:border-nc-400 focus-within:ring-2 focus-within:ring-nc-100">
          <MapPin className="h-4 w-4 shrink-0 text-ink-400" />
          <input
            value={city}
            onChange={(e) => setCity(e.target.value)}
            placeholder="City"
            className="w-full bg-transparent text-[15px] text-ink-900 outline-none placeholder:text-ink-400"
          />
        </label>
        <label className="flex w-28 items-center gap-2.5 rounded-xl border border-ink-200 px-3.5 py-2.5 focus-within:border-nc-400 focus-within:ring-2 focus-within:ring-nc-100">
          <input
            value={country}
            onChange={(e) => setCountry(e.target.value)}
            placeholder="CC"
            maxLength={2}
            className="w-full bg-transparent font-mono text-[15px] text-ink-900 uppercase outline-none placeholder:text-ink-400"
          />
        </label>
        <button
          type="submit"
          disabled={loading}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-nc-900 px-6 py-2.5 text-[15px] font-medium text-white transition hover:bg-nc-800 disabled:opacity-60"
        >
          {loading ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Search className="h-4 w-4" />
          )}
          {loading ? "Searching" : "Search"}
        </button>
      </form>

      {error ? (
        <div className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-[13.5px] text-rose-700">
          {error}
        </div>
      ) : null}

      {hotels.length > 0 ? (
        <>
          <p className="mt-6 text-[13.5px] text-ink-500">
            {hotels.length} properties found
          </p>
          <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {hotels.map((h) => (
              <button
                key={h.id}
                type="button"
                onClick={() => router.push(`/booking/hotels/${h.id}`)}
                className="group overflow-hidden rounded-xl border border-ink-200 bg-white text-left transition hover:-translate-y-0.5 hover:border-nc-200 hover:shadow-lg hover:shadow-ink-900/5"
              >
                <div className="aspect-[4/3] overflow-hidden bg-ink-100">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={h.mainPhoto}
                    alt={h.name}
                    loading="lazy"
                    className="h-full w-full object-cover transition duration-300 group-hover:scale-[1.03]"
                  />
                </div>
                <div className="p-4">
                  <h3 className="text-[15px] font-semibold text-ink-900">
                    {h.name}
                  </h3>
                  <p className="mt-1 flex items-center gap-1.5 text-[13px] text-ink-500">
                    <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                    {h.rating}
                    <span className="text-ink-400">
                      ({h.reviewCount.toLocaleString()} reviews)
                    </span>
                  </p>
                  <p className="mt-1 truncate text-[12.5px] text-ink-400">
                    {h.address}, {h.city}
                  </p>
                </div>
              </button>
            ))}
          </div>
        </>
      ) : null}
    </div>
  );
}

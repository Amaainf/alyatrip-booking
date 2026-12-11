"use client";

import { useEffect, useState } from "react";
import { Plane } from "lucide-react";
import { TravelBrandLoader } from "@/components/booking/TravelBrandLoader";

interface Airport {
  iata: string;
  name: string;
  city: string;
  country: string;
  lat?: number;
  lon?: number;
  hasAirlineService?: boolean;
}

interface Airline {
  iata: string;
  name: string;
  logo?: string;
  active?: boolean;
}

export default function FlightsDirectory() {
  const [airports, setAirports] = useState<Airport[]>([]);
  const [airlines, setAirlines] = useState<Airline[]>([]);
  const [term, setTerm] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      try {
        const res = await fetch("/api/flights/references?limit=30");
        const json = await res.json();
        if (cancelled) return;
        setAirports(json.airports ?? []);
        setAirlines(json.airlines ?? []);
      } catch {
        /* keep the list empty */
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

  const filtered = airports.filter((a) => {
    if (!term.trim()) return true;
    const t = term.trim().toLowerCase();
    return (
      a.iata.toLowerCase().includes(t) ||
      a.name.toLowerCase().includes(t) ||
      a.city.toLowerCase().includes(t) ||
      a.country.toLowerCase().includes(t)
    );
  });

  if (loading) {
    return (
      <TravelBrandLoader
        variant="compact"
        mode="flights"
        title="Chargement aéroports & compagnies"
        subtitle="Amadeus · Sabre · IATA · logos compagnies AH · TK · QR · EK…"
      />
    );
  }

  return (
    <div className="grid gap-10 lg:grid-cols-2">
      <div>
        <h3 className="text-[16px] font-semibold text-ink-900">
          Airports we serve
        </h3>
        <label className="bk-field mt-3">
          <span className="bk-field-label">Search</span>
          <input
            value={term}
            onChange={(e) => setTerm(e.target.value)}
            placeholder="City, airport or IATA code"
            className="bk-field-input"
          />
        </label>

        <ul className="mt-4 max-h-[320px] space-y-1 overflow-y-auto pr-1">
          {filtered.length === 0 ? (
            <li className="py-6 text-center text-[13.5px] text-ink-400">
              No airport matches “{term}”.
            </li>
          ) : null}
          {filtered.map((a) => (
            <li
              key={a.iata}
              className="flex items-center gap-3 rounded-lg px-3 py-2 transition hover:bg-ink-50"
            >
              <span className="flex h-9 w-11 shrink-0 items-center justify-center rounded-md bg-ink-950 font-mono text-[12px] font-semibold text-white">
                {a.iata}
              </span>
              <span className="min-w-0">
                <span className="block truncate text-[13.5px] font-medium text-ink-900">
                  {a.city}
                </span>
                <span className="block truncate text-[12px] text-ink-400">
                  {a.name}
                </span>
              </span>
            </li>
          ))}
        </ul>
      </div>

      <div>
        <h3 className="text-[16px] font-semibold text-ink-900">
          Airlines we work with
        </h3>
        <ul className="mt-4 grid max-h-[320px] grid-cols-2 gap-2 overflow-y-auto pr-1 sm:grid-cols-3">
          {airlines.map((al) => (
            <li
              key={al.iata}
              className="flex items-center gap-2 rounded-lg border border-ink-200 bg-white px-2.5 py-2"
            >
              {al.logo ? (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img
                  src={al.logo}
                  alt=""
                  loading="lazy"
                  className="h-5 w-5 shrink-0 object-contain"
                />
              ) : (
                <Plane className="h-4 w-4 shrink-0 text-ink-300" />
              )}
              <span className="min-w-0">
                <span className="block truncate text-[12.5px] font-medium text-ink-800">
                  {al.name}
                </span>
                <span className="block font-mono text-[10.5px] text-ink-400">
                  {al.iata}
                </span>
              </span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  ArrowUpDown,
  BaggageClaim,
  Clock,
  Loader2,
  Luggage,
  Plane,
  Users,
} from "lucide-react";

/* ─────────────────────────────────────────────────────────────
   API payload types (mirrors src/lib/nuitee/flights.ts)
   ───────────────────────────────────────────────────────────── */

interface Duration {
  iso8601?: string;
  minutes?: number;
}

interface Carrier {
  marketingCode?: string;
  marketingLogo?: string;
  marketingName?: string;
  operatingCode?: string;
  operatingLogo?: string;
  operatingName?: string;
}

interface Segment {
  originCode?: string;
  destinationCode?: string;
  originName?: string;
  destinationName?: string;
  departureTime?: string;
  arrivalTime?: string;
  duration?: Duration;
  carrier?: Carrier;
  flight?: { marketingNumber?: string; operatingNumber?: string };
  stopCount?: number;
  segmentKey?: string;
  direction?: string;
}

interface Offer {
  offerId?: string;
  searchId?: string;
  expiration?: string;
  pricing?: {
    display?: {
      total?: number;
      currency?: string;
      base?: number;
      taxes?: number;
      fees?: number;
      perPassenger?: {
        adult?: { total?: number; currency?: string };
        child?: { total?: number };
        infant?: { total?: number };
      };
    };
  };
  baggage?: {
    hasCarryOnBag?: boolean;
    hasCheckedBag?: boolean;
    included?: {
      bagType?: string;
      description?: string;
      pieces?: number;
      weightKg?: number;
    }[];
  };
  terms?: {
    changeable?: boolean;
    refundable?: boolean;
    summary?: { level?: string; message?: string }[];
  };
  fare?: { family?: string; seatsRemaining?: number };
}

interface Journey {
  cheapestOffer?: Offer;
  offers?: Offer[];
  segments?: Segment[];
  totalDuration?: Duration;
  journeyKey?: string;
  isCheapest?: boolean;
}

interface AirlineRef {
  iata: string;
  name: string;
  logo?: string;
}

interface AirportRef {
  iata: string;
  name: string;
  city?: string;
  country?: string;
}

/* ─────────────────────────────────────────────────────────────
   Helpers
   ───────────────────────────────────────────────────────────── */

function formatDuration(d: Duration | string | undefined): string | null {
  if (!d) return null;
  if (typeof d === "string") return d;
  if (typeof d.minutes === "number") {
    const h = Math.floor(d.minutes / 60);
    const m = d.minutes % 60;
    return h > 0 ? `${h}h ${m.toString().padStart(2, "0")}m` : `${m}m`;
  }
  if (d.iso8601) return d.iso8601;
  return null;
}

/**
 * The API sends local times without a timezone ("2027-01-07T15:10:00").
 * Parsing them as UTC would shift every departure by an hour, so the
 * string is split and the wall-clock time is read directly.
 */
function formatTime(iso: string | undefined): string {
  if (!iso) return "—";
  const m = iso.match(/T(\d{2}):(\d{2})/);
  if (m) return `${m[1]}:${m[2]}`;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleTimeString("en-GB", {
    hour: "2-digit",
    minute: "2-digit",
  });
}

function formatDate(iso: string | undefined): string | null {
  if (!iso) return null;
  const m = iso.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (m) {
    const d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
    if (!Number.isNaN(d.getTime())) {
      return d.toLocaleDateString("en-GB", {
        weekday: "short",
        day: "numeric",
        month: "short",
      });
    }
  }
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? null : d.toLocaleDateString("en-GB");
}

function formatPrice(amount: number | undefined, currency?: string): string | null {
  if (typeof amount !== "number" || Number.isNaN(amount)) return null;
  return new Intl.NumberFormat("en-GB", {
    style: "currency",
    currency: currency ?? "EUR",
    maximumFractionDigits: 2,
  }).format(amount);
}

type SortKey = "price" | "duration" | "departure";

export default function FlightsResults() {
  const params = useSearchParams();

  const origin = params.get("origin") ?? "";
  const destination = params.get("destination") ?? "";
  const checkin = params.get("checkin") ?? "";
  const returnDate = params.get("returnDate") ?? "";
  const adults = params.get("adults") ?? "1";

  const [journeys, setJourneys] = useState<Journey[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [sort, setSort] = useState<SortKey>("price");

  // Reference data (logos, full airport names) resolved by IATA code.
  const [airlines, setAirlines] = useState<AirlineRef[]>([]);
  const [airports, setAirports] = useState<AirportRef[]>([]);

  useEffect(() => {
    let cancelled = false;

    async function search() {
      if (!origin || !destination || !checkin) {
        setError("Fill in the origin, the destination and the departure date.");
        setLoading(false);
        return;
      }

      setLoading(true);
      setError(null);

      const legs = [
        {
          origin: origin.toUpperCase(),
          destination: destination.toUpperCase(),
          date: checkin,
        },
      ];
      if (returnDate) {
        legs.push({
          origin: destination.toUpperCase(),
          destination: origin.toUpperCase(),
          date: returnDate,
        });
      }

      try {
        const res = await fetch("/api/search/flights", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            legs,
            adults: Number(adults) || 1,
            currency: "EUR",
            country: "FR",
          }),
        });
        const json = await res.json();

        if (cancelled) return;

        if (!res.ok) {
          setError(
            json.noAvailability
              ? "No flights available on this route for that date."
              : (json.message ?? "Flight search failed"),
          );
          setJourneys([]);
          return;
        }
        setJourneys(json.journeys ?? json.flights ?? []);
      } catch {
        if (!cancelled) setError("Network error — please try again.");
      } finally {
        // Always clear the spinner: guarding this on `cancelled` leaves the
        // page stuck on "Searching flights…" when the effect is torn down.
        setLoading(false);
      }
    }

    search();
    return () => {
      cancelled = true;
    };
  }, [origin, destination, checkin, returnDate, adults]);

  /**
   * Resolve the reference data for the codes shown in the results.
   * Runs only when the result set changes.
   */
  useEffect(() => {
    if (journeys.length === 0) return;

    const carrierCodes = new Set<string>();
    const airportCodes = new Set<string>();

    for (const j of journeys) {
      for (const s of j.segments ?? []) {
        if (s.carrier?.marketingCode) carrierCodes.add(s.carrier.marketingCode);
        if (s.originCode) airportCodes.add(s.originCode);
        if (s.destinationCode) airportCodes.add(s.destinationCode);
      }
    }

    if (carrierCodes.size === 0 && airportCodes.size === 0) return;

    let cancelled = false;

    async function lookup() {
      try {
        const q = new URLSearchParams();
        if (carrierCodes.size) q.set("airlines", [...carrierCodes].join(","));
        if (airportCodes.size) q.set("airports", [...airportCodes].join(","));

        const res = await fetch(`/api/flights/lookup?${q}`);
        if (!res.ok) return;
        const json = await res.json();
        if (cancelled) return;
        setAirlines(json.airlines ?? []);
        setAirports(json.airports ?? []);
      } catch {
        /* the logos are optional — the results still render without them */
      }
    }

    lookup();
    return () => {
      cancelled = true;
    };
  }, [journeys]);

  const airlineByCode = useMemo(() => {
    const map = new Map<string, AirlineRef>();
    for (const a of airlines) map.set(a.iata?.toUpperCase(), a);
    return map;
  }, [airlines]);

  const airportByCode = useMemo(() => {
    const map = new Map<string, AirportRef>();
    for (const a of airports) map.set(a.iata?.toUpperCase(), a);
    return map;
  }, [airports]);

  /** The sorted list shown to the guest. */
  const sorted = useMemo(() => {
    const list = [...journeys];

    if (sort === "price") {
      list.sort((a, b) => {
        const pa = a.cheapestOffer?.pricing?.display?.total;
        const pb = b.cheapestOffer?.pricing?.display?.total;
        if (typeof pa !== "number") return 1;
        if (typeof pb !== "number") return -1;
        return pa - pb;
      });
    } else if (sort === "duration") {
      list.sort((a, b) => {
        const da = a.totalDuration?.minutes;
        const db = b.totalDuration?.minutes;
        if (typeof da !== "number") return 1;
        if (typeof db !== "number") return -1;
        return da - db;
      });
    } else {
      list.sort((a, b) => {
        const ta = a.segments?.[0]?.departureTime ?? "";
        const tb = b.segments?.[0]?.departureTime ?? "";
        return ta.localeCompare(tb);
      });
    }

    return list;
  }, [journeys, sort]);

  const travellerLabel = `${adults} traveller${adults === "1" ? "" : "s"}`;

  return (
    <div className="bk-section !pt-10">
      <form
        className="flex flex-col gap-3 sm:flex-row"
        action="/booking/flights/search"
      >
        <label className="bk-field flex-1 sm:max-w-32">
          <span className="bk-field-label">From</span>
          <input
            name="origin"
            defaultValue={origin}
            placeholder="CDG"
            maxLength={3}
            className="bk-field-input font-mono uppercase"
          />
        </label>
        <label className="bk-field flex-1 sm:max-w-32">
          <span className="bk-field-label">To</span>
          <input
            name="destination"
            defaultValue={destination}
            placeholder="ALG"
            maxLength={3}
            className="bk-field-input font-mono uppercase"
          />
        </label>
        <label className="bk-field sm:w-36">
          <span className="bk-field-label">Departure</span>
          <input
            type="date"
            name="checkin"
            defaultValue={checkin}
            className="bk-field-input"
          />
        </label>
        <label className="bk-field sm:w-36">
          <span className="bk-field-label">Return</span>
          <input
            type="date"
            name="returnDate"
            defaultValue={returnDate}
            className="bk-field-input"
          />
        </label>
        <label className="bk-field sm:w-28">
          <span className="bk-field-label">Travellers</span>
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
          <Plane className="h-4 w-4" />
          Search
        </button>
      </form>

      <div className="mt-10">
        {loading ? (
          <div className="flex items-center gap-2 text-[14px] text-ink-400">
            <Loader2 className="h-4 w-4 animate-spin" />
            Searching flights…
          </div>
        ) : null}

        {error ? (
          <div className="rounded-xl border border-amber-200 bg-amber-50 px-5 py-4 text-[13.5px] text-amber-800">
            {error}
          </div>
        ) : null}

        {!loading && !error && journeys.length === 0 ? (
          <div className="rounded-xl border border-ink-200 bg-white px-5 py-10 text-center">
            <p className="text-[15px] font-medium text-ink-800">
              No flights found on this route
            </p>
            <p className="mt-1.5 text-[13.5px] text-ink-500">
              Try another date or a different destination.
            </p>
          </div>
        ) : null}

        {journeys.length > 0 ? (
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <p className="text-[13.5px] text-ink-500">
              {journeys.length} flight{journeys.length > 1 ? "s" : ""} found
            </p>

            <div className="flex items-center gap-1.5">
              <ArrowUpDown className="h-3.5 w-3.5 text-ink-400" />
              {(
                [
                  { key: "price", label: "Price" },
                  { key: "duration", label: "Duration" },
                  { key: "departure", label: "Departure" },
                ] as const
              ).map((o) => (
                <button
                  key={o.key}
                  type="button"
                  onClick={() => setSort(o.key)}
                  data-active={sort === o.key}
                  className={`rounded-lg px-2.5 py-1 text-[12.5px] font-medium transition ${
                    sort === o.key
                      ? "bg-ink-900 text-white"
                      : "text-ink-500 hover:bg-ink-100"
                  }`}
                >
                  {o.label}
                </button>
              ))}
            </div>
          </div>
        ) : null}

        <div className="flex flex-col gap-3">
          {sorted.slice(0, 40).map((j, i) => {
            const offer = j.cheapestOffer;
            const segments = j.segments ?? [];
            const price = offer?.pricing?.display;
            const perAdult = price?.perPassenger?.adult;
            const bags = offer?.baggage?.included ?? [];
            const totalStops = segments.reduce(
              (sum, s) => sum + (s.stopCount ?? 0),
              0,
            );

            return (
              <div
                key={j.journeyKey ?? offer?.offerId ?? i}
                className="bk-card flex flex-col gap-4 p-5 sm:flex-row sm:items-center"
              >
                <div className="flex flex-1 flex-col gap-3">
                  {segments.map((s, si) => {
                    const carrier = s.carrier;
                    const logo =
                      carrier?.marketingLogo ??
                      airlineByCode.get(
                        (carrier?.marketingCode ?? "").toUpperCase(),
                      )?.logo;
                    const carrierName =
                      carrier?.marketingName ??
                      airlineByCode.get(
                        (carrier?.marketingCode ?? "").toUpperCase(),
                      )?.name;
                    const originRef = airportByCode.get(
                      (s.originCode ?? "").toUpperCase(),
                    );
                    const destRef = airportByCode.get(
                      (s.destinationCode ?? "").toUpperCase(),
                    );

                    return (
                      <div
                        key={s.segmentKey ?? si}
                        className="flex flex-col gap-2 border-b border-ink-100 pb-3 last:border-0 last:pb-0"
                      >
                        <div className="flex flex-wrap items-center gap-3 text-[13.5px]">
                          <span className="font-mono font-semibold text-ink-900">
                            {s.originCode ?? "—"}
                          </span>
                          <span className="flex items-center gap-1.5 text-ink-400">
                            <span className="h-px w-6 bg-ink-300" />
                            <Plane className="h-3.5 w-3.5" />
                            <span className="h-px w-6 bg-ink-300" />
                          </span>
                          <span className="font-mono font-semibold text-ink-900">
                            {s.destinationCode ?? "—"}
                          </span>
                          <span className="flex items-center gap-1 text-ink-500">
                            <Clock className="h-3.5 w-3.5" />
                            {formatTime(s.departureTime)} –{" "}
                            {formatTime(s.arrivalTime)}
                          </span>
                          {formatDuration(s.duration) ? (
                            <span className="text-ink-400">
                              {formatDuration(s.duration)}
                            </span>
                          ) : null}
                          {s.stopCount ? (
                            <span className="text-[12px] text-amber-600">
                              {s.stopCount} stop{s.stopCount > 1 ? "s" : ""}
                            </span>
                          ) : null}
                        </div>

                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[12px] text-ink-400">
                          {logo ? (
                            /* eslint-disable-next-line @next/next/no-img-element */
                            <img
                              src={logo}
                              alt={carrierName ?? "Airline"}
                              loading="lazy"
                              className="h-5 w-5 shrink-0 object-contain"
                            />
                          ) : null}
                          {carrierName ? (
                            <span className="font-medium text-ink-600">
                              {carrierName}
                            </span>
                          ) : null}
                          {carrier?.marketingCode ? (
                            <span className="font-mono">
                              {carrier.marketingCode}
                            </span>
                          ) : null}
                          {s.flight?.marketingNumber ? (
                            <span className="font-mono">
                              flight {s.flight.marketingNumber}
                            </span>
                          ) : null}
                          {s.direction ? (
                            <span className="rounded bg-ink-100 px-1.5 py-0.5 font-mono text-[10.5px] text-ink-500">
                              {s.direction}
                            </span>
                          ) : null}
                        </div>

                        {(originRef?.name || s.originName) &&
                        (destRef?.name || s.destinationName) ? (
                          <p className="text-[12px] text-ink-400">
                            {originRef?.name ?? s.originName} →{" "}
                            {destRef?.name ?? s.destinationName}
                            {originRef?.city ? ` (${originRef.city})` : ""}
                          </p>
                        ) : null}

                        {formatDate(s.departureTime) ? (
                          <p className="text-[11.5px] text-ink-400">
                            {formatDate(s.departureTime)}
                          </p>
                        ) : null}
                      </div>
                    );
                  })}

                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[12.5px] text-ink-400">
                    <span className="flex items-center gap-1.5">
                      <Users className="h-3.5 w-3.5" />
                      {travellerLabel}
                    </span>
                    {bags.length > 0 ? (
                      <span className="flex items-center gap-1.5">
                        <Luggage className="h-3.5 w-3.5" />
                        {bags
                          .map(
                            (b) =>
                              `${b.pieces ?? 1}× ${b.bagType ?? "bag"}${
                                b.weightKg ? ` ${b.weightKg}kg` : ""
                              }`,
                          )
                          .join(", ")}
                      </span>
                    ) : offer?.baggage?.hasCarryOnBag ? (
                      <span className="flex items-center gap-1.5">
                        <BaggageClaim className="h-3.5 w-3.5" />
                        Cabin bag included
                      </span>
                    ) : null}
                    {totalStops === 0 && segments.length > 0 ? (
                      <span className="text-emerald-600">Direct</span>
                    ) : null}
                    {offer?.terms?.refundable ? (
                      <span className="text-emerald-600">Refundable</span>
                    ) : null}
                    {offer?.fare?.family ? (
                      <span>Fare: {offer.fare.family}</span>
                    ) : null}
                  </div>
                </div>

                <div className="flex items-center justify-between gap-4 sm:flex-col sm:items-end">
                  <div className="text-right">
                    <div className="text-[20px] font-bold text-ink-950">
                      {formatPrice(price?.total, price?.currency) ?? "—"}
                    </div>
                    <div className="text-[11.5px] text-ink-400">
                      {travellerLabel}, total
                    </div>
                    {perAdult && perAdult.total !== price?.total ? (
                      <div className="text-[11.5px] text-ink-400">
                        {formatPrice(perAdult.total, perAdult.currency)} per
                        adult
                      </div>
                    ) : null}
                    {price?.taxes ? (
                      <div className="text-[11px] text-ink-400">
                        incl. {formatPrice(price.taxes, price.currency)} taxes
                      </div>
                    ) : null}
                  </div>
                  {offer?.offerId ? (
                    <Link
                      href={`/booking/flights/checkout?offerId=${encodeURIComponent(offer.offerId)}&searchId=${encodeURIComponent(offer.searchId ?? "")}`}
                      className="rounded-lg bg-nc-900 px-5 py-2.5 text-[13.5px] font-medium text-white transition hover:bg-nc-800"
                    >
                      Select
                    </Link>
                  ) : null}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

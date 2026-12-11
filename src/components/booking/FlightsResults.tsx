"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ArrowUpDown,
  ChevronRight,
  Clock,
  Plane,
  Users,
} from "lucide-react";
import { FlightPartyFields } from "@/components/booking/PartyFields";
import { TravelBrandLoader } from "@/components/booking/TravelBrandLoader";
import {
  flightPartyLabel,
  flightRatesBody,
  readFlightParty,
  saveFlightParty,
  type FlightParty,
} from "@/lib/booking/party";
import { formatMoney } from "@/lib/booking/stay";
import {
  bagLabel,
  cabinKey,
  hasCheckedBag,
  journeyOffers,
  maxStops,
  offerCabin,
  saveFlightPick,
  type FlightJourneyView,
  type FlightOfferView,
} from "@/lib/booking/flight-view";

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
        child?: { total?: number; currency?: string };
        infant?: { total?: number; currency?: string };
      };
    };
  };
  baggage?: FlightOfferView["baggage"];
  terms?: FlightOfferView["terms"];
  fare?: FlightOfferView["fare"];
  seats?: FlightOfferView["seats"];
  segmentAmenities?: FlightOfferView["segmentAmenities"];
  segmentFares?: FlightOfferView["segmentFares"];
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

type SortKey = "price" | "duration" | "departure";

type StopFilter = "all" | "direct" | "one";
type RefundFilter = "all" | "yes" | "no";
type BagFilter = "all" | "checked";
type CabinFilter = "all" | "economy" | "premium" | "business" | "first";

function offerMatches(
  offer: Offer,
  refundable: RefundFilter,
  bag: BagFilter,
  cabin: CabinFilter,
) {
  if (refundable === "yes" && offer.terms?.refundable !== true) return false;
  if (refundable === "no" && offer.terms?.refundable !== false) return false;
  if (bag === "checked" && !hasCheckedBag(offer)) return false;
  if (cabin !== "all" && cabinKey(offerCabin(offer)) !== cabin) return false;
  return true;
}

export default function FlightsResults() {
  const router = useRouter();
  const params = useSearchParams();

  const origin = params.get("origin") ?? "";
  const destination = params.get("destination") ?? "";
  const checkin = params.get("checkin") ?? "";
  const returnDate = params.get("returnDate") ?? "";
  const party = useMemo(() => readFlightParty(params), [params]);
  const partyKey = `${party.adults}|${party.children}|${party.infants}|${party.childrenAges.join(",")}|${party.infantAges.join(",")}|${party.departure}`;
  const [partySeen, setPartySeen] = useState(partyKey);
  const [flightParty, setFlightParty] = useState<FlightParty>(party);
  if (partyKey !== partySeen) {
    setPartySeen(partyKey);
    setFlightParty(readFlightParty(params));
  }
  const airlineQuery = (params.get("airlines") ?? "").toUpperCase();
  const [airlineQuerySeen, setAirlineQuerySeen] = useState(airlineQuery);
  const [airlinesOn, setAirlinesOn] = useState<string[]>(
    airlineQuery.split(",").map((s) => s.trim()).filter((s) => /^[A-Z0-9]{2}$/.test(s)),
  );
  if (airlineQuery !== airlineQuerySeen) {
    setAirlineQuerySeen(airlineQuery);
    setAirlinesOn(
      airlineQuery.split(",").map((s) => s.trim()).filter((s) => /^[A-Z0-9]{2}$/.test(s)),
    );
  }

  const [journeys, setJourneys] = useState<Journey[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [sort, setSort] = useState<SortKey>("price");
  const [stops, setStops] = useState<StopFilter>("all");
  const [refundable, setRefundable] = useState<RefundFilter>("all");
  const [bag, setBag] = useState<BagFilter>("all");
  const [cabin, setCabin] = useState<CabinFilter>("all");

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

      const rates = flightRatesBody(party);
      if (!rates.ok) {
        setError(rates.error);
        setLoading(false);
        return;
      }

      try {
        const res = await fetch("/api/search/flights", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            legs,
            ...rates.body,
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
  }, [origin, destination, checkin, returnDate, party]);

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
    const list = journeys.filter((j) => {
      if (stops !== "all") {
        const n = maxStops(j.segments);
        if (stops === "direct" && n !== 0) return false;
        if (stops === "one" && n > 1) return false;
      }
      if (airlinesOn.length) {
        const code = (j.segments?.[0]?.carrier?.marketingCode ?? "").toUpperCase();
        if (!airlinesOn.includes(code)) return false;
      }
      return journeyOffers(j as FlightJourneyView).some((o) =>
        offerMatches(o as Offer, refundable, bag, cabin),
      );
    });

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
  }, [journeys, sort, stops, refundable, bag, cabin, airlinesOn]);

  const carrierChoices = useMemo(() => {
    const map = new Map<string, string>();
    for (const j of journeys) {
      const carrier = j.segments?.[0]?.carrier;
      const code = (carrier?.marketingCode ?? "").toUpperCase();
      if (code) map.set(code, carrier?.marketingName || code);
    }
    return [...map.entries()].sort((a, b) => {
      const rank = (code: string) => (code === "AH" ? 0 : code === "TK" ? 1 : 2);
      const byRank = rank(a[0]) - rank(b[0]);
      return byRank !== 0 ? byRank : a[1].localeCompare(b[1]);
    });
  }, [journeys]);

  const travellerLabel = flightPartyLabel(party);

  return (
    <div className="bk-section !pt-10">
      <form
        className="flex flex-col flex-wrap gap-3 rounded-xl bg-white p-3 shadow-sm ring-1 ring-ink-900/5 sm:flex-row"
        action="/booking/flights/search"
      >
        <label className="bk-field flex-1 sm:max-w-32">
          <span className="bk-field-label">From</span>
          <input
            name="origin"
            defaultValue={origin}
            placeholder="CDG"
            maxLength={3}
            className="bk-control font-mono uppercase"
          />
        </label>
        <label className="bk-field flex-1 sm:max-w-32">
          <span className="bk-field-label">To</span>
          <input
            name="destination"
            defaultValue={destination}
            placeholder="ALG"
            maxLength={3}
            className="bk-control font-mono uppercase"
          />
        </label>
        <label className="bk-field sm:w-36">
          <span className="bk-field-label">Departure</span>
          <input
            type="date"
            name="checkin"
            defaultValue={checkin}
            className="bk-control"
          />
        </label>
        <label className="bk-field sm:w-36">
          <span className="bk-field-label">Return</span>
          <input
            type="date"
            name="returnDate"
            defaultValue={returnDate}
            className="bk-control"
          />
        </label>
        <div className="sm:basis-full">
          <FlightPartyFields party={flightParty} onChange={setFlightParty} />
        </div>
        {airlinesOn.length > 0 ? (
          <input type="hidden" name="airlines" value={airlinesOn.join(",")} />
        ) : null}
        <button
          type="submit"
          className="bk-cta justify-center px-6 py-2.5 sm:self-end"
        >
          <Plane className="h-4 w-4" />
          Search
        </button>
      </form>

      <div className="mt-10 grid gap-8 lg:grid-cols-[240px_1fr]">
        <aside className="bk-card h-fit p-5 lg:sticky lg:top-24">
          <h2 className="text-[15px] font-semibold text-ink-900">Filtres</h2>
          <FilterGroup
            label="Escales"
            value={stops}
            onChange={setStops}
            options={[
              ["all", "Toutes"],
              ["direct", "Direct"],
              ["one", "1 escale max"],
            ]}
          />
          <FilterGroup
            label="Cabine"
            value={cabin}
            onChange={setCabin}
            options={[
              ["all", "Toutes"],
              ["economy", "Économique"],
              ["premium", "Premium"],
              ["business", "Affaires"],
              ["first", "Première"],
            ]}
          />
          <FilterGroup
            label="Remboursable"
            value={refundable}
            onChange={setRefundable}
            options={[
              ["all", "Tous"],
              ["yes", "Oui"],
              ["no", "Non"],
            ]}
          />
          <FilterGroup
            label="Bagage soute"
            value={bag}
            onChange={setBag}
            options={[
              ["all", "Tous"],
              ["checked", "Inclus"],
            ]}
          />
          {carrierChoices.length > 0 ? (
            <div className="mt-4 border-t border-ink-100 pt-3">
              <p className="text-[11px] font-semibold tracking-[0.1em] text-ink-400 uppercase">
                Compagnie
              </p>
              <div className="mt-2 flex flex-col gap-1.5">
                <button
                  type="button"
                  onClick={() => setAirlinesOn([])}
                  className={`rounded-lg border px-3 py-1.5 text-left text-[13px] font-medium ${
                    airlinesOn.length === 0
                      ? "border-ink-900 bg-ink-900 text-white"
                      : "border-ink-200 text-ink-600"
                  }`}
                >
                  Toutes
                </button>
                {carrierChoices.map(([code, name]) => {
                  const on = airlinesOn.includes(code);
                  return (
                    <button
                      key={code}
                      type="button"
                      onClick={() =>
                        setAirlinesOn((cur) =>
                          cur.includes(code) ? cur.filter((c) => c !== code) : [...cur, code],
                        )
                      }
                      className={`rounded-lg border px-3 py-1.5 text-left text-[13px] font-medium ${
                        on ? "border-ink-900 bg-ink-900 text-white" : "border-ink-200 text-ink-600"
                      }`}
                    >
                      {name} ({code})
                    </button>
                  );
                })}
              </div>
            </div>
          ) : null}
        </aside>
        <div>
        {loading ? (
          <TravelBrandLoader
            variant="compact"
            mode="flights"
            title="Recherche de vols en cours"
            subtitle="Amadeus · Sabre · Travelport + logos compagnies AH · TK · QR · EK…"
          />
        ) : null}

        {error ? (
          <div className="rounded-xl border border-amber-200 bg-amber-50 px-5 py-4 text-[13.5px] text-amber-800">
            {error}
          </div>
        ) : null}

        {!loading && !error && sorted.length === 0 ? (
          <div className="rounded-xl border border-ink-200 bg-white px-5 py-10 text-center">
            <p className="text-[15px] font-medium text-ink-800">
              {journeys.length === 0
                ? "Aucun vol trouvé sur cette route"
                : "Aucun vol pour ces filtres"}
            </p>
            <p className="mt-1.5 text-[13.5px] text-ink-500">
              Essayez une autre date ou une autre destination.
            </p>
          </div>
        ) : null}

        {sorted.length > 0 ? (
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <p className="text-[13.5px] text-ink-500">
              {sorted.length} vols
            </p>

            <div className="flex items-center gap-1.5">
              <ArrowUpDown className="h-3.5 w-3.5 text-ink-400" />
              {(
                [
                  { key: "price", label: "Prix" },
                  { key: "duration", label: "Durée" },
                  { key: "departure", label: "Départ" },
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
            const offer =
              journeyOffers(j as FlightJourneyView).find((o) =>
                offerMatches(o as Offer, refundable, bag, cabin),
              ) ?? j.cheapestOffer;
            const segments = j.segments ?? [];
            const price = offer?.pricing?.display;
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

                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-[12.5px] text-ink-500">
                    <span className="flex items-center gap-1.5">
                      <Users className="h-3.5 w-3.5" />
                      {travellerLabel}
                    </span>
                    {offerCabin(offer ?? {}) ? (
                      <span>{offerCabin(offer ?? {})}</span>
                    ) : null}
                    {offer?.fare?.family ? <span>{offer.fare.family}</span> : null}
                    {bags.length > 0 ? (
                      <span>
                        {bags
                          .map((b) => bagLabel(b.bagType, b.description))
                          .filter((v, n, a) => a.indexOf(v) === n)
                          .join(" · ")}
                      </span>
                    ) : (
                      <span>Sans bagage inclus</span>
                    )}
                    {(offer?.baggage?.paid?.length ?? 0) > 0 ? (
                      <span>{offer?.baggage?.paid?.length} extras bagages</span>
                    ) : null}
                    <span className={offer?.terms?.refundable ? "text-emerald-700" : "text-ink-400"}>
                      {offer?.terms?.refundable ? "Remboursable" : "Non remboursable"}
                    </span>
                    <span>
                      {offer?.terms?.changeable ? "Modifiable" : "Non modifiable"}
                    </span>
                    {totalStops === 0 && segments.length > 0 ? (
                      <span className="text-emerald-700">Direct</span>
                    ) : null}
                  </div>
                </div>

                <div className="flex items-center justify-between gap-4 sm:flex-col sm:items-end">
                  <div className="text-right">
                    <div className="text-[20px] font-bold text-ink-950">
                      {formatMoney(price?.total, price?.currency)}
                    </div>
                    <div className="text-[11.5px] text-ink-400">total</div>
                    {(
                      [
                        ["Adulte", price?.perPassenger?.adult],
                        ["Enfant", price?.perPassenger?.child],
                        ["Bébé", price?.perPassenger?.infant],
                      ] as const
                    ).map(([label, fare]) =>
                      fare?.total != null ? (
                        <div key={label} className="text-[12px] text-ink-700">
                          {label}{" "}
                          <span className="font-semibold text-ink-900">
                            {formatMoney(fare.total, fare.currency ?? price?.currency)}
                          </span>
                        </div>
                      ) : null,
                    )}
                  </div>
                  {offer?.offerId ? (
                    <div className="flex flex-wrap gap-2 sm:justify-end">
                      <button
                        type="button"
                        onClick={() => {
                          saveFlightParty(party);
                          saveFlightPick(j, offer.offerId);
                          router.push("/booking/flights/offer");
                        }}
                        className="result-btn result-btn-ghost"
                      >
                        Voir le tarif
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          saveFlightParty(party);
                          saveFlightPick(j, offer.offerId);
                          router.push("/booking/flights/checkout");
                        }}
                        className="result-btn result-btn-primary"
                      >
                        Réserver
                        <ChevronRight className="h-4 w-4" />
                      </button>
                    </div>
                  ) : null}
                </div>
              </div>
            );
          })}
        </div>
        </div>
      </div>
    </div>
  );
}

function FilterGroup<T extends string>({
  label,
  value,
  onChange,
  options,
}: {
  label: string;
  value: T;
  onChange: (v: T) => void;
  options: [T, string][];
}) {
  return (
    <div className="mt-4 border-t border-ink-100 pt-3">
      <p className="text-[11px] font-semibold tracking-[0.1em] text-ink-400 uppercase">
        {label}
      </p>
      <div className="mt-2 flex flex-col gap-1.5">
        {options.map(([id, text]) => (
          <button
            key={id}
            type="button"
            onClick={() => onChange(id)}
            className={`rounded-lg border px-3 py-1.5 text-left text-[13px] font-medium ${
              value === id
                ? "border-ink-900 bg-ink-900 text-white"
                : "border-ink-200 text-ink-600"
            }`}
          >
            {text}
          </button>
        ))}
      </div>
    </div>
  );
}

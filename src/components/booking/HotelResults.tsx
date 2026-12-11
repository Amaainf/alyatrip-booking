"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  ChevronRight,
  MapPin,
  Search,
  SlidersHorizontal,
  Star,
  Users,
} from "lucide-react";
import SearchFilters from "./SearchFilters";
import { HotelPartyFields } from "@/components/booking/PartyFields";
import { TravelBrandLoader } from "@/components/booking/TravelBrandLoader";
import {
  decodeHotelParty,
  defaultHotelRooms,
  encodeHotelParty,
  hotelOccupancies,
  readHotelParty,
  type HotelRoomDraft,
} from "@/lib/booking/party";
import { boardLabel, boardMatches, formatMoney, nightsBetween } from "@/lib/booking/stay";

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

interface OfferRate {
  name?: string;
  boardType?: string;
  boardName?: string;
  cancellationPolicies?: { refundableTag?: string };
  retailRate?: { total?: { amount?: number; currency?: string }[] };
}

interface Offer {
  roomName: string;
  boardType?: string;
  boardName?: string;
  refundable: boolean;
  total?: number;
  currency?: string;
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
  const [board, setBoard] = useState<string | null>(null);
  const [refundable, setRefundable] = useState<"all" | "yes" | "no">("all");
  const [offers, setOffers] = useState<Record<string, Offer>>({});
  const [ratesLoading, setRatesLoading] = useState(false);

  const city = params.get("cityName") ?? "";
  const country = params.get("countryCode") ?? "";
  const checkin = params.get("checkin") ?? "";
  const checkout = params.get("checkout") ?? "";
  const pricedParty = useMemo(() => readHotelParty(params), [params]);
  const occupancyKey = encodeHotelParty(pricedParty);
  const partyKey = `${occupancyKey}|${params.get("adults") ?? ""}`;
  const [partySeen, setPartySeen] = useState(partyKey);
  const [hotelRooms, setHotelRooms] = useState<HotelRoomDraft[]>(() =>
    readHotelParty(params).map((room) => ({
      adults: room.adults,
      childAges: [...room.childAges],
      babyAges: [...room.babyAges],
    })),
  );
  if (partyKey !== partySeen) {
    setPartySeen(partyKey);
    setHotelRooms(
      readHotelParty(params).map((room) => ({
        adults: room.adults,
        childAges: [...room.childAges],
        babyAges: [...room.babyAges],
      })),
    );
  }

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

  const nights = checkin && checkout ? nightsBetween(checkin, checkout) : 0;
  const canPrice = Boolean(checkin && checkout && hotels.length > 0 && nights > 0);
  const shownOffers = useMemo(() => (canPrice ? offers : {}), [canPrice, offers]);

  useEffect(() => {
    if (!canPrice) return;

    let cancelled = false;

    async function loadRates() {
      setRatesLoading(true);
      try {
        const res = await fetch("/api/search/hotels/rates", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            hotelIds: hotels.map((h) => h.id),
            checkin,
            checkout,
            occupancies: hotelOccupancies(decodeHotelParty(occupancyKey) ?? defaultHotelRooms()),
            currency: "EUR",
            guestNationality: country.length === 2 ? country : "FR",
            maxRatesPerHotel: 8,
            boardType: board ?? undefined,
            refundableRatesOnly: refundable === "yes" ? true : undefined,
          }),
        });
        const json = await res.json();
        if (cancelled || !res.ok) return;

        const next: Record<string, Offer> = {};
        for (const hotel of json.hotels ?? []) {
          const rates: OfferRate[] = (hotel.roomTypes ?? []).flatMap(
            (rt: { rates?: OfferRate[] }) => rt.rates ?? [],
          );
          const rate =
            rates.find((r) => {
              const isRefundable = r.cancellationPolicies?.refundableTag === "RFN";
              if (refundable === "yes" && !isRefundable) return false;
              if (refundable === "no" && isRefundable) return false;
              return boardMatches(board, r.boardType, r.boardName);
            }) ?? (board || refundable !== "all" ? undefined : rates[0]);
          if (!rate) continue;
          const total = rate.retailRate?.total?.[0];
          next[hotel.hotelId] = {
            roomName: rate.name ?? "Chambre",
            boardType: rate.boardType,
            boardName: rate.boardName,
            refundable: rate.cancellationPolicies?.refundableTag === "RFN",
            total: total?.amount,
            currency: total?.currency,
          };
        }
        setOffers(next);
      } catch {
        if (!cancelled) setOffers({});
      } finally {
        if (!cancelled) setRatesLoading(false);
      }
    }

    loadRates();
    return () => {
      cancelled = true;
    };
  }, [canPrice, hotels, checkin, checkout, occupancyKey, country, board, refundable]);

  const visible = useMemo(() => {
    return hotels.filter((h) => {
      const offer = shownOffers[h.id];
      if (!checkin || !checkout) return true;
      if (!offer) {
        if (ratesLoading) return true;
        return Object.keys(shownOffers).length === 0;
      }
      if (refundable === "yes" && !offer.refundable) return false;
      if (refundable === "no" && offer.refundable) return false;
      if (!boardMatches(board, offer.boardType, offer.boardName)) return false;
      return true;
    });
  }, [hotels, shownOffers, checkin, checkout, ratesLoading, refundable, board]);

  const heading = useMemo(() => {
    if (city) return `Hôtels à ${city}`;
    return "Tous les établissements";
  }, [city]);

  return (
    <div className="bk-section !pt-10">
      {/* Search bar */}
      <form className="flex flex-col flex-wrap gap-3 rounded-xl bg-white p-3 shadow-sm ring-1 ring-ink-900/5 sm:flex-row" action="/booking/hotels">
        <label className="bk-field flex-1 sm:max-w-xs">
          <span className="bk-field-label">Destination</span>
          <input
            name="cityName"
            defaultValue={city}
            placeholder="Ville ou hôtel"
            className="bk-control"
          />
        </label>
        <label className="bk-field w-24">
          <span className="bk-field-label">Country</span>
          <input
            name="countryCode"
            defaultValue={country}
            placeholder="FR"
            maxLength={2}
            className="bk-control font-mono"
          />
        </label>
        <label className="bk-field sm:w-36">
          <span className="bk-field-label">Arrivée</span>
          <input
            type="date"
            name="checkin"
            defaultValue={checkin}
            className="bk-control"
          />
        </label>
        <label className="bk-field sm:w-36">
          <span className="bk-field-label">Départ</span>
          <input
            type="date"
            name="checkout"
            defaultValue={checkout}
            className="bk-control"
          />
        </label>
        <div className="sm:basis-full">
          <HotelPartyFields rooms={hotelRooms} onChange={setHotelRooms} />
        </div>
        <button
          type="submit"
          className="bk-cta justify-center px-6 py-2.5 sm:self-end"
        >
          <Search className="h-4 w-4" />
          Rechercher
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
            Filtres
          </button>
          <div className={showFilters ? "block" : "hidden lg:block"}>
            <SearchFilters
              value={facilities}
              onChange={setFacilities}
              minRating={minRating}
              onMinRating={setMinRating}
              starRating={starRating}
              onStarRating={setStarRating}
              board={board}
              onBoard={setBoard}
              refundable={refundable}
              onRefundable={setRefundable}
            />
          </div>
        </div>

        <div>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-[20px] font-bold tracking-tight text-ink-950">
              {heading}
            </h2>
            {!loading && visible.length > 0 ? (
              <p className="text-[13px] text-ink-500">
                {visible.length} établissement{visible.length > 1 ? "s" : ""} trouvé
                {visible.length > 1 ? "s" : ""}
                {ratesLoading ? " · prix en cours" : ""}
              </p>
            ) : null}
          </div>

          {loading ? (
            <div className="mt-6">
              <TravelBrandLoader
                variant="compact"
                mode="hotels"
                title="Recherche d’hôtels en cours"
                subtitle="Partenaires Booking · Agoda · Expedia + chaînes Marriott · Hilton · Accor…"
              />
            </div>
          ) : null}

          {error ? (
            <div className="mt-6 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-[13.5px] text-rose-700">
              {error}
            </div>
          ) : null}

          {!loading && !error && visible.length === 0 ? (
            <div className="mt-6 rounded-xl border border-ink-200 bg-white px-5 py-10 text-center">
              <p className="text-[15px] font-medium text-ink-800">
                Aucun établissement ne correspond à ces filtres
              </p>
              <p className="mt-1.5 text-[13.5px] text-ink-500">
                Retirez un filtre ou élargissez vos dates.
              </p>
            </div>
          ) : null}

          <div className="mt-6 flex flex-col gap-4">
            {!loading
              ? visible.map((h) => {
                  const offer = shownOffers[h.id];
                  const stayQuery = new URLSearchParams();
                  if (checkin) stayQuery.set("checkin", checkin);
                  if (checkout) stayQuery.set("checkout", checkout);
                  stayQuery.set("occupancy", occupancyKey);
                  stayQuery.set("adults", String(pricedParty[0]?.adults ?? 2));
                  const href = stayQuery.size
                    ? `/booking/hotels/${h.id}?${stayQuery}`
                    : `/booking/hotels/${h.id}`;
                  const perNight =
                    offer?.total != null && nights > 0 ? offer.total / nights : null;

                  return (
                    <article
                      key={h.id}
                      className="bk-card group flex flex-col overflow-hidden sm:flex-row"
                    >
                      <Link
                        href={href}
                        className="relative aspect-[4/3] w-full shrink-0 overflow-hidden bg-ink-100 sm:aspect-auto sm:w-64"
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={h.mainPhoto}
                          alt={h.name}
                          loading="lazy"
                          className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                        />
                      </Link>

                      <div className="flex flex-1 flex-col justify-center gap-4 p-5 sm:flex-row sm:items-center sm:justify-between">
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            {h.stars ? (
                              <span className="bk-badge bg-ink-950 text-white">{h.stars}★</span>
                            ) : null}
                            <span className="flex items-center gap-1 text-[13px] text-ink-600">
                              <Star className="h-3.5 w-3.5 fill-gold-400 text-gold-400" />
                              {h.rating}
                              <span className="text-ink-400">({h.reviewCount.toLocaleString()})</span>
                            </span>
                          </div>

                          <h3 className="mt-2 text-[17px] font-semibold text-ink-900">
                            <Link href={href} className="hover:underline">
                              {h.name}
                            </Link>
                          </h3>

                          <p className="mt-1.5 flex items-center gap-1.5 text-[13px] text-ink-500">
                            <MapPin className="h-3.5 w-3.5 shrink-0 text-ink-400" />
                            {h.address}, {h.city}
                          </p>

                          {offer ? (
                            <p className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-[12.5px] text-ink-500">
                              <span className="font-medium text-ink-700">{offer.roomName}</span>
                              <span>{boardLabel(offer.boardType, offer.boardName)}</span>
                              <span className={offer.refundable ? "text-emerald-700" : "text-ink-400"}>
                                {offer.refundable ? "Remboursable" : "Non remboursable"}
                              </span>
                            </p>
                          ) : (
                            <p className="mt-3 flex items-center gap-1.5 text-[12.5px] text-ink-400">
                              <Users className="h-3.5 w-3.5" />
                              {checkin && checkout
                                ? ratesLoading
                                  ? "Prix en cours…"
                                  : "Pas de tarif pour ces dates"
                                : "Choisissez des dates pour voir le prix"}
                            </p>
                          )}
                        </div>

                        <div className="mt-1 flex shrink-0 flex-col gap-2 border-t border-ink-100 pt-3 sm:mt-0 sm:min-w-[11.5rem] sm:border-0 sm:pt-0 sm:items-end">
                          {offer?.total != null ? (
                            <div className="sm:text-right">
                              <p className="text-[20px] font-bold text-ink-950">
                                {formatMoney(perNight, offer.currency)}
                              </p>
                              <p className="text-[12px] text-ink-500">par chambre / nuit</p>
                              <p className="mt-1 text-[13.5px] font-semibold text-ink-800">
                                {formatMoney(offer.total, offer.currency)}
                              </p>
                              <p className="text-[12px] text-ink-400">
                                séjour · {nights} nuit{nights > 1 ? "s" : ""}
                              </p>
                            </div>
                          ) : null}
                          <div className="flex flex-wrap gap-2 sm:justify-end">
                            <Link href={href} className="result-btn result-btn-ghost">
                              Voir l’hôtel
                            </Link>
                            <Link href={href} className="result-btn result-btn-primary">
                              {offer?.total != null ? "Réserver" : "Choisir"}
                              <ChevronRight className="h-4 w-4" />
                            </Link>
                          </div>
                        </div>
                      </div>
                    </article>
                  );
                })
              : null}
          </div>
        </div>
      </div>
    </div>
  );
}

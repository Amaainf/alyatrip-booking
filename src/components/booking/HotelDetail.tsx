"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { hotelOccupancies, hotelPartyLabel, readHotelParty } from "@/lib/booking/party";
import { boardLabel, boardMatches, formatMoney } from "@/lib/booking/stay";
import {
  ArrowLeft,
  BedDouble,
  Building2,
  Check,
  Clock,
  Coffee,
  Dumbbell,
  Info,
  Loader2,
  MapPin,
  ParkingCircle,
  PawPrint,
  Plane,
  ShieldCheck,
  Sparkles,
  Star,
  Users,
  UtensilsCrossed,
  Waves,
  Wifi,
  Zap,
} from "lucide-react";
import { TravelBrandLoader } from "@/components/booking/TravelBrandLoader";

/* ─────────────────────────────────────────────────────────────
   API payload types (mirrors src/lib/nuitee/hotels.ts)
   ───────────────────────────────────────────────────────────── */

interface HotelImage {
  url: string;
  urlHd?: string;
  caption?: string;
  order?: number;
  defaultImage?: boolean;
}

interface HotelRoom {
  id?: number;
  roomName?: string;
  roomTitle?: string;
  description?: string;
  markdownDescription?: string;
  roomSizeSquare?: number;
  roomSizeUnit?: string;
  maxAdults?: number;
  maxChildren?: number;
  maxOccupancy?: number;
  bedTypes?: { quantity?: number; bedType?: string; bedSize?: string }[];
  roomAmenities?: { amenitiesId?: number; name?: string }[];
}

interface PolicyAttributes {
  checkIn?: { from?: string; until?: string | null };
  checkOut?: { until?: string | null };
  minimumCheckInAge?: number | null;
  children?: { allowed?: boolean; cribAvailable?: boolean };
  pets?: { allowed?: boolean };
  deposit?: { required?: boolean | null; amount?: number | null; currency?: string | null };
  payment?: { cardsAccepted?: boolean; cashAccepted?: boolean | null };
  wifi?: { inRoom?: boolean; free?: boolean };
  parking?: { selfParking?: boolean; free?: boolean; valet?: boolean };
  facilities?: {
    nonSmokingProperty?: boolean;
    elevator?: boolean;
    fitnessCenter?: boolean;
    pool?: boolean;
    sauna?: boolean;
    spaServices?: boolean;
  };
  foodAndDrink?: {
    bar?: boolean;
    restaurant?: boolean;
    roomService?: boolean;
    breakfastAvailable?: boolean;
  };
  houseRules?: string | null;
  cancellationTerms?: string | null;
}

interface HotelDetailData {
  id: string;
  name: string;
  rating?: number;
  reviewCount?: number;
  stars?: number;
  main_photo?: string;
  hotelImages?: HotelImage[];
  videoUrl?: string;
  address?: string;
  zip?: string;
  city?: string;
  country?: string;
  latitude?: number;
  longitude?: number;
  hotelDescription?: string;
  markdownDescription?: string;
  hotelImportantInformation?: string;
  facilities?: { facilityId?: number; name?: string; group?: string | null }[];
  hotelFacilities?: string[];
  checkinCheckoutTimes?: {
    checkin_start?: string;
    checkin_end?: string;
    checkout?: string;
    instructions?: string[];
    special_instructions?: string;
  };
  policyAttributes?: PolicyAttributes;
  rooms?: HotelRoom[];
  chain?: string;
  hotelType?: string;
  phone?: string;
  email?: string;
  parking?: string;
  petsAllowed?: boolean;
  childAllowed?: boolean;
  poi?: { name?: string; category?: string; distanceKm?: number }[];
}

interface Money {
  amount?: number;
  currency?: string;
}

interface CancelPolicyInfo {
  cancelTime?: string;
  amount?: number;
  currency?: string;
  type?: string;
  timezone?: string;
}

interface Rate {
  rateId: string;
  name: string;
  boardName?: string;
  boardType?: string;
  maxOccupancy?: number;
  adultCount?: number;
  childCount?: number;
  occupancyNumber?: number;
  remarks?: string;
  retailRate?: {
    total?: Money[];
    suggestedSellingPrice?: Money[];
    taxesAndFees?: {
      included?: boolean;
      description?: string;
      amount?: number;
      currency?: string;
    }[];
  };
  cancellationPolicies?: {
    cancelPolicyInfos?: CancelPolicyInfo[];
    hotelRemarks?: string[];
    refundableTag?: string;
  };
}

interface RoomType {
  offerId: string;
  roomTypeId?: string;
  supplier?: string;
  rateType?: string;
  offerRetailRate?: { amount?: number; currency?: string };
  rates?: Rate[];
}

/* ─────────────────────────────────────────────────────────────
   Helpers
   ───────────────────────────────────────────────────────────── */

/**
 * The API returns HTML in `hotelDescription` and plain text in
 * `markdownDescription`. Strip any tag that slipped through so no raw
 * markup reaches the page.
 */
function stripHtml(value: string): string {
  return value
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/(p|div|li|h[1-6])>/gi, "\n")
    .replace(/<li[^>]*>/gi, "• ")
    .replace(/<[^>]+>/g, "")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    // The API mixes HTML and Markdown in the same fields — `**bold**` and
    // `*italic*` were reaching the page as raw text.
    .replace(/\*\*([^*]+)\*\*/g, "$1")
    .replace(/__([^_]+)__/g, "$1")
    .replace(/`([^`]+)`/g, "$1")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

function formatDate(value?: string): string | null {
  if (!value) return null;
  const d = new Date(value.replace(" ", "T"));
  if (Number.isNaN(d.getTime())) return value;
  return d.toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

/** Maps a facility name to one of the icon keys below. */
function facilityIconKey(name: string): string {
  const n = name.toLowerCase();
  if (/(wifi|internet)/.test(n)) return "wifi";
  if (/(pool|swim|sauna|spa|wellness)/.test(n)) return "pool";
  if (/(gym|fitness)/.test(n)) return "gym";
  if (/(parking|garage)/.test(n)) return "parking";
  if (/(restaurant|bar|dining|breakfast)/.test(n)) return "restaurant";
  if (/(shuttle|airport|transfer)/.test(n)) return "shuttle";
  if (/(pet|dog|cat)/.test(n)) return "pets";
  if (/(business|meeting|banquet|conference)/.test(n)) return "business";
  if (/(air condition|heating|climate)/.test(n)) return "ac";
  if (/(elevator|lift)/.test(n)) return "elevator";
  if (/(front desk|24-hour|reception)/.test(n)) return "desk";
  return "default";
}

const FACILITY_ICONS: Record<string, typeof Wifi> = {
  wifi: Wifi,
  pool: Waves,
  gym: Dumbbell,
  parking: ParkingCircle,
  restaurant: UtensilsCrossed,
  shuttle: Plane,
  pets: PawPrint,
  business: Building2,
  ac: Zap,
  elevator: ArrowLeft,
  desk: Clock,
  default: Sparkles,
};

function nightsBetween(checkin: string, checkout: string): number {
  const a = new Date(checkin).getTime();
  const b = new Date(checkout).getTime();
  if (Number.isNaN(a) || Number.isNaN(b)) return 0;
  return Math.max(0, Math.round((b - a) / 86400000));
}

type HotelTab = "rooms" | "hotel" | "amenities" | "info" | "reviews";

interface GuestReview {
  id?: number;
  score?: number;
  country?: string;
  type?: string;
  name?: string;
  date?: string;
  headline?: string;
  pros?: string;
  cons?: string;
}

interface ReviewSentiment {
  categories: { name: string; rating: number; description: string }[];
  pros: string[];
  cons: string[];
}

const GUEST_TYPE: Record<string, string> = {
  family_with_children: "Famille",
  couple: "Couple",
  solo_traveler: "Seul",
  solo: "Seul",
  group: "Groupe",
  friends: "Amis",
  business: "Affaires",
};

const REVIEW_TOPIC: Record<string, string> = {
  Cleanliness: "Propreté",
  Service: "Service",
  Location: "Emplacement",
  "Room Quality": "Chambre",
  Amenities: "Équipements",
  "Value for Money": "Rapport qualité-prix",
  "Food and Beverage": "Restauration",
  "Overall Experience": "Ensemble",
};

function reviewDate(iso?: string) {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return new Intl.DateTimeFormat("fr-FR", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(d);
}

export default function HotelDetail({ hotelId }: { hotelId: string }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [tab, setTab] = useState<HotelTab>("rooms");
  const [boardFilter, setBoardFilter] = useState<string | null>(null);
  const [refundFilter, setRefundFilter] = useState<"all" | "yes" | "no">("all");
  const [pickedRateId, setPickedRateId] = useState<string | null>(null);
  const [reviewPack, setReviewPack] = useState<{
    hotelId: string;
    reviews: GuestReview[];
    sentiment: ReviewSentiment | null;
    total: number | null;
  } | null>(null);
  const reviews = reviewPack?.hotelId === hotelId ? reviewPack.reviews : null;
  const sentiment = reviewPack?.hotelId === hotelId ? reviewPack.sentiment : null;
  const reviewTotal = reviewPack?.hotelId === hotelId ? reviewPack.total : null;
  const [reviewsLoading, setReviewsLoading] = useState(false);
  const [reviewsError, setReviewsError] = useState<string | null>(null);

  const [hotel, setHotel] = useState<HotelDetailData | null>(null);
  const [roomTypes, setRoomTypes] = useState<RoomType[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [ratesError, setRatesError] = useState<string | null>(null);

  // The stay being priced: 30 days out → +3 days, so the sandbox has
  // inventory. Kept in state so the room list can show the stay length.
  const [stay, setStay] = useState({ checkin: "", checkout: "" });

  // The gallery is a controlled component: the hero shows `activePhoto`,
  // the thumbs switch it.
  const [activePhoto, setActivePhoto] = useState(0);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      setLoading(true);
      setError(null);
      setRatesError(null);

      const checkin =
        searchParams.get("checkin") ||
        new Date(Date.now() + 86400000 * 30).toISOString().slice(0, 10);
      const checkout =
        searchParams.get("checkout") ||
        new Date(Date.now() + 86400000 * 33).toISOString().slice(0, 10);
      const occupancies = hotelOccupancies(readHotelParty(searchParams));

      try {
        const detailRes = await fetch(
          `/api/hotels/${encodeURIComponent(hotelId)}`,
        );
        const detailJson = await detailRes.json();
        if (!detailRes.ok) {
          throw new Error(detailJson.message ?? "Failed to load the hotel");
        }

        const ratesRes = await fetch("/api/search/hotels/rates", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            hotelIds: [hotelId],
            checkin,
            checkout,
            occupancies,
            currency: "EUR",
            guestNationality: "FR",
          }),
        });
        const ratesJson = await ratesRes.json();

        if (cancelled) return;

        setHotel(detailJson.hotel ?? detailJson);
        setStay({ checkin, checkout });
        setRoomTypes(ratesJson.roomTypes ?? ratesJson.data?.[0]?.roomTypes ?? []);
        if (!ratesRes.ok) {
          setRatesError(
            ratesJson.noAvailability
              ? "No availability for these dates — try another stay length."
              : (ratesJson.message ?? "Could not load live rates."),
          );
        }
      } catch (e) {
        if (!cancelled) {
          setError(e instanceof Error ? e.message : "Failed to load");
        }
      } finally {
        // Always clear the spinner: guarding this on `cancelled` leaves the
        // page stuck on "Loading…" when the effect is torn down.
        setLoading(false);
      }
    }

    load();
    return () => {
      cancelled = true;
    };
  }, [hotelId, searchParams]);

  useEffect(() => {
    if (tab !== "reviews" || reviews !== null) return;
    let cancelled = false;
    const timer = window.setTimeout(() => {
      if (cancelled) return;
      setReviewsLoading(true);
      setReviewsError(null);

      fetch(`/api/hotels/${encodeURIComponent(hotelId)}/reviews`)
        .then(async (res) => {
          const json = await res.json();
          if (!res.ok) throw new Error(json.message ?? "Avis indisponibles");
          if (cancelled) return;
          setReviewPack({
            hotelId,
            reviews: json.reviews ?? [],
            sentiment: json.sentiment ?? null,
            total: json.total ?? null,
          });
        })
        .catch((e) => {
          if (!cancelled) {
            setReviewsError(e instanceof Error ? e.message : "Avis indisponibles");
          }
        })
        .finally(() => {
          if (!cancelled) setReviewsLoading(false);
        });
    }, 0);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [tab, hotelId, reviews]);

  /** The photos: the API list, with the main photo first if it is missing. */
  const photos = useMemo<HotelImage[]>(() => {
    if (!hotel) return [];
    const list = [...(hotel.hotelImages ?? [])];
    const main = hotel.main_photo;
    if (main && !list.some((p) => p.url === main || p.urlHd === main)) {
      list.unshift({ url: main, caption: "Property" });
    }
    return list;
  }, [hotel]);

  const description = useMemo(() => {
    if (!hotel) return "";
    const raw = hotel.markdownDescription || hotel.hotelDescription || "";
    return stripHtml(raw);
  }, [hotel]);

  const descriptionParagraphs = useMemo(
    () => description.split(/\n{2,}/).map((p) => p.trim()).filter(Boolean),
    [description],
  );

  /** Amenity names: `hotelFacilities` (names) merged with `facilities` (ids). */
  const amenities = useMemo(() => {
    if (!hotel) return [];
    const names = new Set<string>();
    for (const f of hotel.hotelFacilities ?? []) {
      if (f) names.add(f);
    }
    for (const f of hotel.facilities ?? []) {
      if (f?.name) names.add(f.name);
    }
    return [...names];
  }, [hotel]);

  const topAmenities = useMemo(() => {
    const priority = [
      "wifi",
      "pool",
      "gym",
      "parking",
      "restaurant",
      "shuttle",
      "pets",
      "business",
      "ac",
      "elevator",
      "desk",
    ];
    return [...amenities]
      .sort((a, b) => {
        const ia = priority.indexOf(facilityIconKey(a));
        const ib = priority.indexOf(facilityIconKey(b));
        return (ia === -1 ? 99 : ia) - (ib === -1 ? 99 : ib);
      })
      .slice(0, 12);
  }, [amenities]);

  const checkinOut = hotel?.checkinCheckoutTimes;
  const checkinFrom =
    hotel?.policyAttributes?.checkIn?.from ?? checkinOut?.checkin_start;
  const checkoutBy =
    hotel?.policyAttributes?.checkOut?.until ?? checkinOut?.checkout;

  const stayNights = useMemo(
    () => nightsBetween(stay.checkin, stay.checkout),
    [stay.checkin, stay.checkout],
  );

  const roomOffers = useMemo(
    () =>
      roomTypes
        .flatMap((rt) => (rt.rates ?? []).map((rate) => ({ rt, rate })))
        .filter(({ rate }) => {
          const isRefundable = rate.cancellationPolicies?.refundableTag === "RFN";
          if (refundFilter === "yes" && !isRefundable) return false;
          if (refundFilter === "no" && isRefundable) return false;
          return boardMatches(boardFilter, rate.boardType, rate.boardName);
        })
        .slice(0, 16),
    [roomTypes, refundFilter, boardFilter],
  );
  const picked = roomOffers.find(({ rate }) => rate.rateId === pickedRateId) ?? roomOffers[0];

  function payRoom(item: (typeof roomOffers)[number]) {
    const total = item.rate.retailRate?.total?.[0];
    const party = readHotelParty(searchParams);
    sessionStorage.setItem(
      "alya-hotel",
      JSON.stringify({
        offerId: item.rt.offerId,
        hotelId,
        rateId: item.rate.rateId,
        hotelName: hotel?.name,
        roomName: item.rate.name,
        board: boardLabel(item.rate.boardType, item.rate.boardName),
        amount: total?.amount,
        currency: total?.currency,
        checkin: stay.checkin,
        checkout: stay.checkout,
        occupancyLabel: hotelPartyLabel(party),
      }),
    );
    const q = new URLSearchParams({
      offerId: item.rt.offerId,
      hotelId,
      rateId: item.rate.rateId,
    });
    router.push(`/booking/checkout?${q.toString()}`);
  }

  if (loading) {
    return (
      <TravelBrandLoader
        variant="compact"
        mode="hotels"
        title="Chargement de l'établissement"
        subtitle="Agrégation Booking.com · Agoda · Tripadvisor et disponibilités partenaires…"
      />
    );
  }

  if (!hotel) {
    return (
      <div className="rounded-xl border border-rose-200 bg-rose-50 px-5 py-6 text-[13.5px] text-rose-700">
        {error ?? "This property could not be loaded."}
      </div>
    );
  }

  const heroPhoto = photos[activePhoto] ?? photos[0];

  return (
    <div>
      <button
        type="button"
        onClick={() => router.back()}
        className="inline-flex items-center gap-1.5 text-[13px] text-ink-500 transition hover:text-nc-700"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Back
      </button>

      {error ? (
        <p className="mt-4 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-[13.5px] text-amber-800">
          {error}
        </p>
      ) : null}

      {/* ── Gallery ─────────────────────────────────────────── */}
      {photos.length > 0 ? (
        <div className="mt-4">
          <div className="overflow-hidden rounded-2xl border border-ink-200 bg-ink-100">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={heroPhoto?.urlHd ?? heroPhoto?.url}
              alt={heroPhoto?.caption ?? hotel.name}
              className="aspect-[21/9] w-full object-cover"
              onError={(e) => {
                // Fall back to the plain URL when the HD variant 404s.
                const img = e.currentTarget;
                if (img.src !== heroPhoto?.url) img.src = heroPhoto?.url ?? "";
              }}
            />
          </div>

          {photos.length > 1 ? (
            <div className="mt-3 grid grid-cols-4 gap-2 sm:grid-cols-6 lg:grid-cols-8">
              {photos.slice(0, 8).map((p, i) => (
                <button
                  key={`${p.url}-${i}`}
                  type="button"
                  onClick={() => setActivePhoto(i)}
                  className={`aspect-[4/3] overflow-hidden rounded-lg border-2 bg-ink-100 transition ${
                    activePhoto === i
                      ? "border-gold-500"
                      : "border-transparent opacity-70 hover:opacity-100"
                  }`}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={p.url}
                    alt={p.caption ?? `${hotel.name} photo ${i + 1}`}
                    loading="lazy"
                    className="h-full w-full object-cover"
                  />
                </button>
              ))}
            </div>
          ) : null}
        </div>
      ) : null}

      {/* ── Title block ────────────────────────────────────── */}
      <div className="mt-6 flex flex-wrap items-start justify-between gap-4">
        <div className="max-w-2xl">
          {hotel.chain && hotel.chain !== "Not Available" ? (
            <p className="bk-eyebrow">{hotel.chain}</p>
          ) : hotel.hotelType ? (
            <p className="bk-eyebrow">{hotel.hotelType}</p>
          ) : null}

          <h1 className="mt-2 text-[28px] leading-tight font-bold tracking-tight text-ink-950">
            {hotel.name}
          </h1>

          <p className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[13.5px] text-ink-500">
            {hotel.rating ? (
              <span className="flex items-center gap-1.5">
                <Star className="h-3.5 w-3.5 fill-gold-400 text-gold-400" />
                <span className="font-semibold text-ink-800">
                  {hotel.rating.toFixed(1)}
                </span>
                <span className="text-ink-400">
                  ({hotel.reviewCount?.toLocaleString() ?? 0} reviews)
                </span>
              </span>
            ) : null}

            {hotel.stars ? (
              <span className="flex items-center gap-0.5 text-ink-400">
                {Array.from({ length: hotel.stars }).map((_, i) => (
                  <Star
                    key={i}
                    className="h-3 w-3 fill-ink-400 text-ink-400"
                  />
                ))}
                <span className="ml-1">{hotel.stars}-star</span>
              </span>
            ) : null}

            {hotel.address ? (
              <span className="flex items-center gap-1.5">
                <MapPin className="h-3.5 w-3.5 text-ink-400" />
                {hotel.address}
                {hotel.zip ? `, ${hotel.zip}` : ""}
                {hotel.city ? `, ${hotel.city}` : ""}
                {hotel.country ? `, ${hotel.country.toUpperCase()}` : ""}
              </span>
            ) : null}
          </p>

          {hotel.latitude && hotel.longitude ? (
            <p className="mt-1.5 text-[12px] text-ink-400">
              {hotel.latitude.toFixed(5)}, {hotel.longitude.toFixed(5)}
            </p>
          ) : null}
        </div>
      </div>

      <div className="mt-6 flex flex-wrap gap-2">
        {(
          [
            ["rooms", "Chambres"],
            ["hotel", "Hôtel"],
            ["amenities", "Équipements"],
            ["reviews", "Avis"],
            ["info", "Infos"],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => setTab(id)}
            className={`rounded-lg px-4 py-2 text-[13.5px] font-semibold transition ${
              tab === id
                ? "bg-ink-900 text-white"
                : "border border-ink-200 bg-white text-ink-600 hover:border-ink-400"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === "hotel" || tab === "amenities" || tab === "info" ? (
      <div className="mt-6">
        <div className="min-w-0">
          {tab === "hotel" && descriptionParagraphs.length > 0 ? (
            <section>
              <h2 className="bk-heading !text-[20px]">À propos de l’établissement</h2>
              <div className="mt-3 space-y-3 text-[14.5px] leading-relaxed text-ink-600">
                {descriptionParagraphs.map((p, i) => (
                  <p key={i}>{p}</p>
                ))}
              </div>
            </section>
          ) : null}

          {tab === "info" && hotel.hotelImportantInformation ? (
            <section className="mt-8">
              <h2 className="flex items-center gap-2 text-[17px] font-semibold tracking-tight text-ink-900">
                <Info className="h-4 w-4 text-gold-600" />
                Good to know
              </h2>
              <p className="mt-2.5 whitespace-pre-line text-[14px] leading-relaxed text-ink-600">
                {stripHtml(hotel.hotelImportantInformation)}
              </p>
            </section>
          ) : null}

          {/* Amenities */}
          {tab === "amenities" && topAmenities.length > 0 ? (
            <section className="mt-8">
              <h2 className="text-[17px] font-semibold tracking-tight text-ink-900">
                Amenities
              </h2>
              <ul className="mt-4 grid gap-x-6 gap-y-3 sm:grid-cols-2 lg:grid-cols-3">
                {topAmenities.map((a) => {
                  const Icon =
                    FACILITY_ICONS[facilityIconKey(a)] ?? Sparkles;
                  return (
                    <li
                      key={a}
                      className="flex items-start gap-2.5 text-[13.5px] text-ink-600"
                    >
                      <Icon className="mt-0.5 h-4 w-4 shrink-0 text-ink-400" />
                      <span>{a}</span>
                    </li>
                  );
                })}
              </ul>
              {amenities.length > topAmenities.length ? (
                <details className="mt-4">
                  <summary className="cursor-pointer text-[13px] font-semibold text-gold-600">
                    Show all {amenities.length} amenities
                  </summary>
                  <ul className="mt-3 grid gap-x-6 gap-y-2 sm:grid-cols-2 lg:grid-cols-3">
                    {amenities.slice(topAmenities.length).map((a) => (
                      <li
                        key={a}
                        className="flex items-start gap-2.5 text-[13px] text-ink-500"
                      >
                        <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" />
                        <span>{a}</span>
                      </li>
                    ))}
                  </ul>
                </details>
              ) : null}
            </section>
          ) : null}

          {/* Room types from the hotel content API */}
          {tab === "hotel" && hotel.rooms && hotel.rooms.length > 0 ? (
            <section className="mt-8">
              <h2 className="text-[17px] font-semibold tracking-tight text-ink-900">
                Room types
              </h2>
              <div className="mt-4 flex flex-col gap-3">
                {hotel.rooms.map((r, i) => (
                  <div
                    key={r.id ?? i}
                    className="rounded-xl border border-ink-200 bg-white p-4"
                  >
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <h3 className="text-[14.5px] font-semibold text-ink-900">
                        {r.roomTitle ?? r.roomName ?? `Room ${i + 1}`}
                      </h3>
                      {r.maxOccupancy ? (
                        <span className="flex items-center gap-1 text-[12.5px] text-ink-400">
                          <Users className="h-3 w-3" />
                          Max {r.maxOccupancy} guests
                        </span>
                      ) : null}
                    </div>

                    {r.roomSizeSquare ? (
                      <p className="mt-1 text-[12.5px] text-ink-400">
                        {r.roomSizeSquare} {r.roomSizeUnit ?? "sqm"}
                        {r.bedTypes?.length
                          ? ` · ${r.bedTypes
                              .map(
                                (b) =>
                                  `${b.quantity ?? 1}× ${b.bedType ?? "bed"}`,
                              )
                              .join(", ")}`
                          : ""}
                      </p>
                    ) : null}

                    {r.markdownDescription || r.description ? (
                      <p className="mt-2 text-[13px] leading-relaxed text-ink-500">
                        {stripHtml(r.markdownDescription || r.description || "")}
                      </p>
                    ) : null}

                    {r.roomAmenities?.length ? (
                      <p className="mt-2 text-[12px] text-ink-400">
                        {r.roomAmenities
                          .slice(0, 8)
                          .map((a) => stripHtml(a.name ?? ""))
                          .filter(Boolean)
                          .join(" · ")}
                      </p>
                    ) : null}
                  </div>
                ))}
              </div>
            </section>
          ) : null}
        </div>

        {/* ── Side panel ─────────────────────────────────────── */}
        {tab === "info" ? (
        <aside>
          <div className="rounded-xl border border-ink-200 bg-white p-5">
            <h2 className="text-[15px] font-semibold text-ink-900">
              Good to know
            </h2>

            <dl className="mt-4 flex flex-col gap-3.5 text-[13px]">
              <div className="flex items-start gap-2.5">
                <Clock className="mt-0.5 h-4 w-4 shrink-0 text-ink-400" />
                <div>
                  <dt className="text-ink-400">Check-in</dt>
                  <dd className="font-medium text-ink-800">
                    {checkinFrom ?? "—"}
                    {checkinOut?.checkin_end
                      ? ` – ${checkinOut.checkin_end}`
                      : ""}
                  </dd>
                </div>
              </div>

              <div className="flex items-start gap-2.5">
                <Clock className="mt-0.5 h-4 w-4 shrink-0 text-ink-400" />
                <div>
                  <dt className="text-ink-400">Check-out</dt>
                  <dd className="font-medium text-ink-800">
                    {checkoutBy ?? "—"}
                  </dd>
                </div>
              </div>

              {hotel.policyAttributes?.minimumCheckInAge ? (
                <div className="flex items-start gap-2.5">
                  <Users className="mt-0.5 h-4 w-4 shrink-0 text-ink-400" />
                  <div>
                    <dt className="text-ink-400">Minimum check-in age</dt>
                    <dd className="font-medium text-ink-800">
                      {hotel.policyAttributes.minimumCheckInAge} years
                    </dd>
                  </div>
                </div>
              ) : null}

              {hotel.policyAttributes?.wifi ? (
                <div className="flex items-start gap-2.5">
                  <Wifi className="mt-0.5 h-4 w-4 shrink-0 text-ink-400" />
                  <div>
                    <dt className="text-ink-400">Wi-Fi</dt>
                    <dd className="font-medium text-ink-800">
                      {hotel.policyAttributes.wifi.free
                        ? "Free, in the rooms"
                        : "Paid, in the rooms"}
                    </dd>
                  </div>
                </div>
              ) : null}

              {hotel.policyAttributes?.parking ? (
                <div className="flex items-start gap-2.5">
                  <ParkingCircle className="mt-0.5 h-4 w-4 shrink-0 text-ink-400" />
                  <div>
                    <dt className="text-ink-400">Parking</dt>
                    <dd className="font-medium text-ink-800">
                      {hotel.policyAttributes.parking.free
                        ? "Free on site"
                        : "Paid on site"}
                    </dd>
                  </div>
                </div>
              ) : null}

              {hotel.policyAttributes?.foodAndDrink?.breakfastAvailable !==
              undefined ? (
                <div className="flex items-start gap-2.5">
                  <Coffee className="mt-0.5 h-4 w-4 shrink-0 text-ink-400" />
                  <div>
                    <dt className="text-ink-400">Breakfast</dt>
                    <dd className="font-medium text-ink-800">
                      {hotel.policyAttributes.foodAndDrink.breakfastAvailable
                        ? "Available"
                        : "Not available"}
                    </dd>
                  </div>
                </div>
              ) : null}

              {hotel.petsAllowed !== undefined ? (
                <div className="flex items-start gap-2.5">
                  <PawPrint className="mt-0.5 h-4 w-4 shrink-0 text-ink-400" />
                  <div>
                    <dt className="text-ink-400">Pets</dt>
                    <dd className="font-medium text-ink-800">
                      {hotel.petsAllowed ? "Allowed" : "Not allowed"}
                    </dd>
                  </div>
                </div>
              ) : null}

              {hotel.phone ? (
                <div className="flex items-start gap-2.5">
                  <Info className="mt-0.5 h-4 w-4 shrink-0 text-ink-400" />
                  <div>
                    <dt className="text-ink-400">Phone</dt>
                    <dd className="font-medium text-ink-800">{hotel.phone}</dd>
                  </div>
                </div>
              ) : null}
            </dl>

            {hotel.policyAttributes?.houseRules ? (
              <p className="mt-4 border-t border-ink-100 pt-3 text-[12.5px] leading-relaxed text-ink-500">
                {stripHtml(hotel.policyAttributes.houseRules)}
              </p>
            ) : null}
          </div>

          {hotel.poi && hotel.poi.length > 0 ? (
            <div className="mt-4 rounded-xl border border-ink-200 bg-white p-5">
              <h2 className="text-[15px] font-semibold text-ink-900">
                Nearby
              </h2>
              <ul className="mt-3 flex flex-col gap-2">
                {hotel.poi.slice(0, 6).map((p, i) => (
                  <li
                    key={`${p.name}-${i}`}
                    className="flex items-center justify-between gap-3 text-[13px]"
                  >
                    <span className="truncate text-ink-700">{p.name}</span>
                    {p.distanceKm != null ? (
                      <span className="shrink-0 text-ink-400">
                        {p.distanceKm.toFixed(1)} km
                      </span>
                    ) : null}
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
        </aside>
        ) : null}
      </div>
      ) : null}

      {tab === "reviews" ? (
        <div className="mt-6">
          {reviewsLoading ? (
            <p className="flex items-center gap-2 text-[14px] text-ink-400">
              <Loader2 className="h-4 w-4 animate-spin" />
              Chargement des avis…
            </p>
          ) : null}
          {reviewsError ? (
            <p className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-[13.5px] text-amber-800">
              {reviewsError}
            </p>
          ) : null}
          {!reviewsLoading && !reviewsError && reviews && reviews.length === 0 ? (
            <p className="rounded-xl border border-ink-200 bg-white px-4 py-4 text-[13.5px] text-ink-500">
              Aucun avis pour cet hôtel.
            </p>
          ) : null}

          {sentiment && sentiment.categories.length > 0 ? (
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {sentiment.categories.map((c) => (
                <div key={c.name} className="rounded-xl border border-ink-200 bg-white p-3">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-[13px] font-semibold text-ink-800">
                      {REVIEW_TOPIC[c.name] ?? c.name}
                    </p>
                    <span className="text-[13px] font-bold text-ink-950">{c.rating}</span>
                  </div>
                  {c.description ? (
                    <p className="mt-1 line-clamp-3 text-[12px] leading-relaxed text-ink-500">
                      {c.description}
                    </p>
                  ) : null}
                </div>
              ))}
            </div>
          ) : null}

          {sentiment && (sentiment.pros.length > 0 || sentiment.cons.length > 0) ? (
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              {sentiment.pros.length > 0 ? (
                <div className="rounded-xl border border-ink-200 bg-white p-4">
                  <p className="text-[13px] font-semibold text-ink-900">Points forts</p>
                  <ul className="mt-2 flex flex-col gap-1.5 text-[13px] text-ink-600">
                    {sentiment.pros.slice(0, 6).map((p) => (
                      <li key={p}>{p}</li>
                    ))}
                  </ul>
                </div>
              ) : null}
              {sentiment.cons.length > 0 ? (
                <div className="rounded-xl border border-ink-200 bg-white p-4">
                  <p className="text-[13px] font-semibold text-ink-900">Points faibles</p>
                  <ul className="mt-2 flex flex-col gap-1.5 text-[13px] text-ink-600">
                    {sentiment.cons.slice(0, 6).map((p) => (
                      <li key={p}>{p}</li>
                    ))}
                  </ul>
                </div>
              ) : null}
            </div>
          ) : null}

          {reviews && reviews.length > 0 ? (
            <div className="mt-4 flex flex-col gap-3">
              <p className="text-[13px] text-ink-500">
                {reviewTotal ?? reviews.length} avis
              </p>
              {reviews.map((r) => (
                <article
                  key={r.id ?? `${r.name}-${r.date}`}
                  className="rounded-xl border border-ink-200 bg-white p-4"
                >
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                    <span className="text-[15px] font-bold text-ink-950">
                      {r.score ?? "—"}
                    </span>
                    <span className="text-[13.5px] font-semibold text-ink-800">
                      {r.name || "Voyageur"}
                    </span>
                    {r.type ? (
                      <span className="text-[12px] text-ink-400">
                        {GUEST_TYPE[r.type] ?? r.type.replace(/_/g, " ")}
                      </span>
                    ) : null}
                    {r.country ? (
                      <span className="font-mono text-[11px] uppercase text-ink-400">
                        {r.country}
                      </span>
                    ) : null}
                    {reviewDate(r.date) ? (
                      <span className="text-[12px] text-ink-400">{reviewDate(r.date)}</span>
                    ) : null}
                  </div>
                  {r.headline ? (
                    <p className="mt-2 text-[14px] font-medium text-ink-900">{r.headline}</p>
                  ) : null}
                  {r.pros ? (
                    <p className="mt-1.5 text-[13px] leading-relaxed text-ink-600">{r.pros}</p>
                  ) : null}
                  {r.cons ? (
                    <p className="mt-1 text-[13px] leading-relaxed text-ink-400">{r.cons}</p>
                  ) : null}
                </article>
              ))}
            </div>
          ) : null}
        </div>
      ) : null}

      {/* ── Available rooms ─────────────────────────────────── */}
      {tab === "rooms" ? (
      <>
      <div className="mt-6 flex flex-wrap gap-2">
        {(
          [
            [null, "Toutes les pensions"],
            ["RO", "Chambre seule"],
            ["BI", "Petit-déjeuner"],
            ["HB", "Demi-pension"],
            ["FB", "Pension complète"],
            ["AI", "Tout compris"],
          ] as const
        ).map(([id, label]) => (
          <button
            key={label}
            type="button"
            onClick={() => setBoardFilter(id)}
            className={`rounded-full border px-3 py-1 text-[12.5px] font-medium ${
              boardFilter === id
                ? "border-ink-900 bg-ink-900 text-white"
                : "border-ink-200 bg-white text-ink-600"
            }`}
          >
            {label}
          </button>
        ))}
        {(
          [
            ["all", "Remboursable : tous"],
            ["yes", "Remboursable : oui"],
            ["no", "Remboursable : non"],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => setRefundFilter(id)}
            className={`rounded-full border px-3 py-1 text-[12.5px] font-medium ${
              refundFilter === id
                ? "border-ink-900 bg-ink-900 text-white"
                : "border-ink-200 bg-white text-ink-600"
            }`}
          >
            {label}
          </button>
        ))}
      </div>
      <h2 className="mt-5 text-[19px] font-semibold tracking-tight text-ink-900">
        Chambres et prix
      </h2>
      {stay.checkin && stay.checkout ? (
        <p className="mt-1 text-[13px] text-ink-500">
          {stay.checkin} → {stay.checkout}
          {stayNights > 0 ? ` · ${stayNights} nuit${stayNights > 1 ? "s" : ""}` : ""}
          {` · ${hotelPartyLabel(readHotelParty(searchParams))}`}
        </p>
      ) : null}

      {ratesError ? (
        <p className="mt-4 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-[13.5px] text-amber-800">
          {ratesError}
        </p>
      ) : null}

      {!ratesError && roomTypes.length === 0 ? (
        <p className="mt-4 rounded-xl border border-ink-200 bg-white px-4 py-4 text-[13.5px] text-ink-500">
          No live availability for this property right now.
        </p>
      ) : null}

      <div className="mt-4 flex flex-col gap-3 pb-24">
        {roomOffers.map(({ rt, rate }, i) => {
          const total = rate.retailRate?.total?.[0];
          const cancel = rate.cancellationPolicies?.cancelPolicyInfos?.[0];
          const refundable =
            rate.cancellationPolicies?.refundableTag === "RFN";
          const taxes = rate.retailRate?.taxesAndFees ?? [];
          const perNightText =
            total?.amount != null && stayNights > 0
              ? formatMoney(total.amount / stayNights, total.currency)
              : null;
          const perNight = perNightText && perNightText !== "—" ? perNightText : null;

          return (
            <div
              key={`${rt.offerId}-${i}`}
              className={`flex flex-col gap-4 rounded-xl border bg-white p-4 sm:flex-row sm:items-center ${
                picked?.rate.rateId === rate.rateId ? "border-ink-900" : "border-ink-200"
              }`}
            >
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-nc-50 text-nc-700">
                <BedDouble className="h-5 w-5" />
              </span>

              <div className="min-w-0 flex-1">
                <h3 className="text-[14.5px] font-semibold text-ink-900">
                  {rate.name}
                </h3>

                <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[12.5px] text-ink-500">
                  {rate.maxOccupancy ? (
                    <span className="flex items-center gap-1">
                      <Users className="h-3 w-3" />
                      Max {rate.maxOccupancy} guests
                    </span>
                  ) : null}
                  <span>{boardLabel(rate.boardType, rate.boardName)}</span>
                  <span className="flex items-center gap-1">
                    <ShieldCheck
                      className={`h-3 w-3 ${refundable ? "text-emerald-600" : "text-ink-400"}`}
                    />
                    {refundable ? "Remboursable" : "Non remboursable"}
                  </span>
                </p>

                {cancel ? (
                  <p className="mt-1.5 text-[12.5px] text-ink-500">
                    {cancel.type === "percent"
                      ? `Cancel free before ${formatDate(cancel.cancelTime) ?? cancel.cancelTime}`
                      : `Free cancellation until ${formatDate(cancel.cancelTime) ?? cancel.cancelTime}`}
                  </p>
                ) : null}

                {taxes.length > 0 ? (
                  <p className="mt-1 text-[12px] text-ink-400">
                    {taxes
                      .map(
                        (t) =>
                          `${t.description ?? "Tax"}${t.included ? " included" : " on site"}`,
                      )
                      .join(" · ")}
                  </p>
                ) : null}
              </div>

              <div className="sm:text-right">
                {perNight ? (
                  <>
                    <div className="text-[20px] font-bold text-ink-950">{perNight}</div>
                    <div className="text-[11.5px] text-ink-400">par chambre / nuit</div>
                  </>
                ) : null}
                <div className="mt-1 text-[14px] font-semibold text-ink-800">
                  {formatMoney(total?.amount, total?.currency) ?? "—"}
                </div>
                <div className="text-[11.5px] text-ink-400">
                  {total ? `séjour · ${stayNights} nuit${stayNights > 1 ? "s" : ""}` : ""}
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  setPickedRateId(rate.rateId);
                  payRoom({ rt, rate });
                }}
                className="result-btn result-btn-primary shrink-0"
              >
                Réserver
              </button>
            </div>
          );
        })}
      </div>
      {picked ? (
        <div className="fixed inset-x-0 bottom-0 z-40 border-t border-ink-200 bg-white px-4 py-3">
          <div className="mx-auto flex max-w-[1100px] items-center justify-between gap-3">
            <p className="min-w-0 truncate text-[14px] text-ink-700">
              <span className="font-semibold text-ink-950">
                {formatMoney(
                  picked.rate.retailRate?.total?.[0]?.amount,
                  picked.rate.retailRate?.total?.[0]?.currency,
                )}
              </span>
              <span className="ml-2">{picked.rate.name}</span>
            </p>
            <button
              type="button"
              onClick={() => payRoom(picked)}
              className="result-btn result-btn-primary shrink-0 px-6 py-3 text-[15px]"
            >
              Réserver maintenant
            </button>
          </div>
        </div>
      ) : null}
      </>
      ) : null}
    </div>
  );
}

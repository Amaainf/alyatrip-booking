/** Fields returned by POST /flights/rates. Display only, no extra lookup. */

export interface FlightBag {
  bagType?: string;
  description?: string;
  pieces?: number;
  weightKg?: number | null;
  size?: string;
  pricing?: { display?: { amount?: number; currency?: string } };
}

export interface FlightOfferView {
  offerId?: string;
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
  baggage?: {
    hasCarryOnBag?: boolean;
    hasCheckedBag?: boolean;
    included?: FlightBag[];
    paid?: FlightBag[];
  };
  terms?: {
    changeable?: boolean;
    refundable?: boolean;
    hasChangeFee?: boolean;
    changeFee?: { pricing?: { display?: { amount?: number; currency?: string } } };
    summary?: { level?: string; message?: string }[];
  };
  fare?: {
    family?: string;
    seatsRemaining?: number;
    mixedCabin?: boolean;
    mixedFareFamily?: boolean;
  };
  loyaltyProgramsSupported?: boolean;
  seats?: { seatReservation?: { description?: string; status?: string } };
  segmentAmenities?: {
    segmentKey?: string;
    amenities?: {
      name?: string;
      category?: string;
      available?: boolean;
      chargeable?: boolean;
    }[];
  }[];
  segmentFares?: {
    cabin?: string;
    fareFamily?: string;
    fareBasisCode?: string;
    bookingCode?: string;
    segmentKey?: string;
  }[];
}

export interface FlightSegmentView {
  originCode?: string;
  destinationCode?: string;
  originName?: string;
  destinationName?: string;
  departureTime?: string;
  arrivalTime?: string;
  duration?: { minutes?: number; iso8601?: string };
  carrier?: {
    marketingCode?: string;
    marketingName?: string;
    marketingLogo?: string;
    operatingCode?: string;
    operatingName?: string;
  };
  flight?: { marketingNumber?: string; operatingNumber?: string };
  stopCount?: number;
  direction?: string;
  segmentKey?: string;
}

export interface FlightJourneyView {
  cheapestOffer?: FlightOfferView;
  offers?: FlightOfferView[];
  segments?: FlightSegmentView[];
  totalDuration?: { minutes?: number; iso8601?: string };
  journeyKey?: string;
  legDurations?: {
    direction?: string;
    dayChange?: number;
    overnightFlight?: boolean;
    duration?: { minutes?: number };
  }[];
}

const STORE = "alya-flight";

export function journeyOffers(j: FlightJourneyView): FlightOfferView[] {
  if (j.offers?.length) return j.offers;
  return j.cheapestOffer ? [j.cheapestOffer] : [];
}

/** Stops on the busiest leg. A return flight is not counted as a stop. */
export function maxStops(segments: { direction?: string; stopCount?: number }[] = []) {
  const groups = new Map<string, number>();
  for (const s of segments) {
    const d = s.direction || "OUTBOUND";
    groups.set(d, (groups.get(d) ?? 0) + 1 + (s.stopCount ?? 0));
  }
  let max = 0;
  for (const n of groups.values()) max = Math.max(max, Math.max(0, n - 1));
  return max;
}

export function cabinKey(cabin?: string) {
  const n = (cabin ?? "").toLowerCase();
  if (n.includes("premium")) return "premium";
  if (n.includes("business")) return "business";
  if (n.includes("first")) return "first";
  if (n.includes("eco")) return "economy";
  return "";
}

export function offerCabin(offer: FlightOfferView) {
  return offer.segmentFares?.find((f) => f.cabin)?.cabin ?? "";
}

export function hasCheckedBag(offer: FlightOfferView) {
  if (offer.baggage?.hasCheckedBag) return true;
  return (offer.baggage?.included ?? []).some(
    (b) => (b.bagType ?? "").toLowerCase() === "checked",
  );
}

export function bagLabel(type?: string, description?: string) {
  const t = (type ?? "").toLowerCase();
  const d = (description ?? "").toLowerCase();
  if (t === "personal" || d.includes("personal")) return "Affaire personnelle";
  if (t === "cabin" || t === "carry" || d.includes("cabin") || d.includes("carry")) {
    return "Bagage cabine";
  }
  if (t === "checked" || d.includes("checked")) return "Bagage soute";
  return description || type || "Bagage";
}

export function saveFlightPick(journey: FlightJourneyView, offerId?: string) {
  if (typeof window === "undefined") return;
  sessionStorage.setItem(STORE, JSON.stringify({ journey, offerId }));
}

export function loadFlightPick(): { journey: FlightJourneyView; offerId?: string } | null {
  if (typeof window === "undefined") return null;
  const raw = sessionStorage.getItem(STORE);
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as { journey?: FlightJourneyView; offerId?: string };
    if (!parsed.journey) return null;
    return { journey: parsed.journey, offerId: parsed.offerId };
  } catch {
    return null;
  }
}

export interface FlightGate {
  ready: boolean;
  journey: FlightJourneyView | null;
  offerId?: string;
}

const FLIGHT_PENDING: FlightGate = { ready: false, journey: null };
let flightRaw: string | null | undefined;
let flightGate: FlightGate = FLIGHT_PENDING;

/** Cached client read. The server snapshot stays pending so hydration matches the old effect. */
export function flightGateSnapshot(): FlightGate {
  const raw = sessionStorage.getItem(STORE);
  if (flightRaw === raw && flightGate.ready) return flightGate;
  const pick = loadFlightPick();
  flightRaw = raw;
  flightGate = { ready: true, journey: pick?.journey ?? null, offerId: pick?.offerId };
  return flightGate;
}

export function flightGateServerSnapshot(): FlightGate {
  return FLIGHT_PENDING;
}

export function subscribeBrowserStore() {
  return () => {};
}

export function selectedFlightOfferId(pick: { journey: FlightJourneyView; offerId?: string } | null) {
  const offers = pick?.journey.offers?.length
    ? pick.journey.offers
    : pick?.journey.cheapestOffer
      ? [pick.journey.cheapestOffer]
      : [];
  return offers.find((offer) => offer.offerId === pick?.offerId)?.offerId ?? offers[0]?.offerId ?? null;
}

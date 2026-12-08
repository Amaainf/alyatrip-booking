/**
 * Flights product — Flights API (v3.0).
 *
 * Flow: POST /flights/rates → POST /flights/verify → POST /flights/prebooks
 *       → POST /flights/bookings
 *
 * The flights booking uses its own payment.method enum, which differs
 * from the hotel one.
 */

import { nuiteeGet, nuiteePost } from "./client";
import type { NuiteeOptions } from "./client";

export type FlightPaymentMethod =
  | "TRANSACTION_ID"
  | "CREDIT"
  | "THIRD_PARTY"
  | "CREDIT_CARD"
  | "CREDIT_CARD_SCHEDULED"
  | "ACC_CREDIT_CARD";

export type CabinClass =
  | "ECONOMY"
  | "PREMIUM_ECONOMY"
  | "BUSINESS"
  | "FIRST";

export type TravelPurpose = "LEISURE" | "BUSINESS";

export type LegDirection = "OUTBOUND" | "INBOUND";

export interface FlightMoneyAmount {
  amount?: number;
  currency?: string;
}

/** spec: legs[] item — required: origin, destination, date */
export interface FlightLeg {
  origin: string;
  destination: string;
  date: string;
  direction?: LegDirection;
  filters?: Record<string, unknown>;
}

/** spec: passengers[] item — 6 required fields */
export interface FlightPassenger {
  passengerType: number;
  firstName: string;
  lastName: string;
  birthday: string;
  gender: string;
  nationality: string;
  middleName?: string;
  title?: string;
  documentNumber?: string;
  documentType?: string;
  documentIssueCountry?: string;
  documentExpiry?: string;
  loyaltyPrograms?: unknown[];
}

/** spec: contact — required: firstName, lastName, email, phoneCountryCode, phoneNumber */
export interface FlightContact {
  firstName: string;
  lastName: string;
  email: string;
  phoneCountryCode: string;
  phoneNumber: string;
  middleName?: string;
}

export interface FlightSegment {
  originCode?: string;
  destinationCode?: string;
  originName?: string;
  destinationName?: string;
  /** ISO-8601 without timezone, e.g. "2027-01-07T15:10:00" */
  departureTime?: string;
  arrivalTime?: string;
  duration?: { iso8601?: string; minutes?: number };
  carrier?: {
    marketingCode?: string;
    marketingLogo?: string;
    marketingName?: string;
    operatingCode?: string;
    operatingLogo?: string;
    operatingName?: string;
  };
  flight?: { marketingNumber?: string; operatingNumber?: string };
  stopCount?: number;
  segmentKey?: string;
  direction?: "OUTBOUND" | "INBOUND";
}

export interface FlightOfferPricing {
  display?: {
    total?: number;
    currency?: string;
    base?: number;
    fees?: number;
    taxes?: number;
    perPassenger?: {
      adult?: { base?: number; total?: number; currency?: string; taxes?: number };
      child?: { base?: number; total?: number; currency?: string; taxes?: number };
      infant?: { base?: number; total?: number; currency?: string; taxes?: number };
    };
  };
  converted?: boolean;
}

export interface FlightBaggage {
  hasCarryOnBag?: boolean;
  hasCheckedBag?: boolean;
  included?: {
    bagType?: string;
    description?: string;
    passengerType?: string;
    pieces?: number;
    unit?: string;
    weightKg?: number;
  }[];
}

export interface FlightOffer {
  offerId?: string;
  searchId?: string;
  expiration?: string;
  pricing?: FlightOfferPricing;
  baggage?: FlightBaggage;
  terms?: {
    changeable?: boolean;
    refundable?: boolean;
    summary?: { level?: string; message?: string }[];
    changeFee?: { pricing?: { display?: { amount?: number; currency?: string } } };
    hasChangeFee?: boolean;
  };
  fare?: { family?: string; seatsRemaining?: number };
  segmentFares?: {
    bookingCode?: string;
    cabin?: string;
    fareBasisCode?: string;
    fareFamily?: string;
    segmentKey?: string;
  }[];
}

export interface FlightJourney {
  cheapestOffer?: FlightOffer;
  offers?: FlightOffer[];
  segments?: FlightSegment[];
  totalDuration?: { iso8601?: string; minutes?: number };
  journeyKey?: string;
  isCheapest?: boolean;
  legDurations?: { direction?: string; duration?: { minutes?: number } }[];
}

/** POST /flights/rates — the response wraps the journeys per data[] entry. */
export interface FlightRatesResult {
  data: { journeys?: FlightJourney[] }[];
}

/** spec: POST /flights/rates — required: legs, adults, currency */
export interface FlightRatesParams {
  legs: FlightLeg[];
  adults: number;
  currency: string;
  children?: number;
  infants?: number;
  childrenAges?: number[];
  infantAges?: number[];
  cabinClass?: CabinClass;
  country?: string;
  margin?: Record<string, unknown>;
  filters?: Record<string, unknown>;
  sort?: Record<string, unknown>;
  sessionId?: string;
}

export interface FlightPrebookResponse {
  prebookId: string;
  transactionId?: string;
  secretKey?: string;
  price?: number;
  currency?: string;
  [key: string]: unknown;
}

/** spec: POST /flights/bookings — required: prebookId, payment */
export interface FlightBookParams {
  prebookId: string;
  payment:
    | { method: "TRANSACTION_ID"; transactionId: string }
    | {
        method: "CREDIT_CARD" | "CREDIT_CARD_SCHEDULED";
        billingInfo: unknown;
        token?: string;
      }
    | { method: "CREDIT" | "THIRD_PARTY" | "ACC_CREDIT_CARD" };
  clientReference?: string;
  customTags?: Record<string, string>;
  metadata?: Record<string, unknown>;
  sessionId?: string;
}

/** POST /flights/rates — search flights (legs-based itinerary). */
export async function searchFlightRates(
  params: FlightRatesParams,
  options?: NuiteeOptions,
) {
  return nuiteePost<FlightRatesResult>("/flights/rates", params, options);
}

/** POST /flights/rates/matrix — flexible-date price matrix. */
export async function searchFlightMatrix(
  params: Record<string, unknown>,
  options?: NuiteeOptions,
) {
  return nuiteePost<{ data: unknown[] }>("/flights/rates/matrix", params, options);
}

/** POST /flights/verify — verify a flight offer. */
export async function verifyFlightOffer(
  params: { offerId: string; options?: unknown; sessionId?: string },
  options?: NuiteeOptions,
) {
  return nuiteePost<{ data: unknown }>("/flights/verify", params, options);
}

/**
 * POST /flights/prebooks — checkout session.
 *
 * Required: offerId, contact, passengers.
 * With usePaymentSdk: true the response carries the Stripe client secret.
 */
export async function prebookFlight(
  params: {
    offerId: string;
    contact: FlightContact;
    passengers: FlightPassenger[];
    usePaymentSdk?: boolean;
    travelPurpose?: TravelPurpose;
    voucherCode?: string;
    payment?: {
      descriptorSuffix?: string;
      paymentMethodConfiguration?: string;
    };
    metadata?: Record<string, unknown>;
    includeCreditBalance?: boolean;
    sessionId?: string;
  },
  options?: NuiteeOptions,
) {
  return nuiteePost<{ data: FlightPrebookResponse }>(
    "/flights/prebooks",
    params,
    options,
  );
}

/** GET /flights/prebooks/{prebookId} — prebook details. */
export async function getFlightPrebook(
  prebookId: string,
  params: { includeCreditBalance?: boolean } = {},
  options?: NuiteeOptions,
) {
  return nuiteeGet<{ data: unknown }>(
    `/flights/prebooks/${encodeURIComponent(prebookId)}`,
    params,
    options,
  );
}

/**
 * POST /flights/bookings — confirm the flight booking.
 *
 * CREDIT_CARD and CREDIT_CARD_SCHEDULED must be sent to the PCI host
 * (https://pci-book.liteapi.travel); sending them to the main API returns
 * an "invalid payment method" error. The host is selected automatically
 * from the payment method.
 */
export async function bookFlight(
  params: FlightBookParams,
  options?: NuiteeOptions,
) {
  const method = params.payment.method;
  const needsPci =
    method === "CREDIT_CARD" || method === "CREDIT_CARD_SCHEDULED";

  return nuiteePost<{ data: unknown }>(
    "/flights/bookings",
    params,
    { ...options, pci: needsPci },
  );
}

/** GET /flights/bookings/{bookingId} — booking details. */
export async function getFlightBooking(
  bookingId: string,
  options?: NuiteeOptions,
) {
  return nuiteeGet<{ data: unknown }>(
    `/flights/bookings/${encodeURIComponent(bookingId)}`,
    undefined,
    options,
  );
}

/** GET /flights/bookings — list bookings. */
export async function listFlightBookings(
  params: { airlinePnr?: string; lastName?: string } = {},
  options?: NuiteeOptions,
) {
  return nuiteeGet<{ data: unknown[] }>("/flights/bookings", params, options);
}

/** GET /flights/bookings/{bookingId}/cancellations — cancellation quote. */
export async function getFlightCancellationQuote(
  bookingId: string,
  options?: NuiteeOptions,
) {
  return nuiteeGet<{ data: unknown }>(
    `/flights/bookings/${encodeURIComponent(bookingId)}/cancellations`,
    undefined,
    options,
  );
}

/** POST /flights/bookings/{bookingId}/cancellations — cancel a booking. */
export async function cancelFlightBooking(
  bookingId: string,
  params: Record<string, unknown> = {},
  options?: NuiteeOptions,
) {
  return nuiteePost<{ data: unknown }>(
    `/flights/bookings/${encodeURIComponent(bookingId)}/cancellations`,
    params,
    options,
  );
}

export interface Airport {
  iata: string;
  icao?: string;
  name: string;
  city?: string;
  state?: string;
  country?: string;
  lat?: number;
  lon?: number;
  tz?: string;
  hasAirlineService?: boolean;
}

export interface Airline {
  iata: string;
  name: string;
  logo?: string;
  active?: boolean;
}

/**
 * The reference endpoints wrap their payload in an ARRAY:
 *   { data: [ { airports: [...] } ] }
 * and each entry may itself be an array — so the list is flattened.
 * (Reading `data.airports` directly returns nothing and silently empties
 * every list built on top of it.)
 */
function flattenList<T>(
  data: unknown[] | undefined,
  key: string,
): T[] {
  const out: T[] = [];
  for (const entry of data ?? []) {
    const list = (entry as Record<string, unknown> | null)?.[key];
    if (Array.isArray(list)) out.push(...(list as T[]));
    else if (list) out.push(list as T);
  }
  return out;
}

/** GET /data/flights/airports — search airports. */
export async function searchAirports(
  params: { q?: string; limit?: number } = {},
  options?: NuiteeOptions,
) {
  // The API wraps the list: { data: [ { airports: [...] } ] }
  const res = await nuiteeGet<{ data: unknown[] }>(
    "/data/flights/airports/",
    params,
    options,
  );
  return { airports: flattenList<Airport>(res.data, "airports") };
}

/** GET /data/flights/airlines — list airlines. */
export async function listAirlines(
  params: {
    q?: string;
    limit?: number;
    activeOnly?: boolean;
    alliance?: string;
  } = {},
  options?: NuiteeOptions,
) {
  // The API wraps the list: { data: [ { airlines: [...] } ] }
  const res = await nuiteeGet<{ data: unknown[] }>(
    "/data/flights/airlines/",
    params,
    options,
  );
  return { airlines: flattenList<Airline>(res.data, "airlines") };
}

/** GET /data/flights/airports/iatas/{iataCode} — one airport by code. */
export async function getAirport(
  iataCode: string,
  options?: NuiteeOptions,
) {
  const res = await nuiteeGet<{ data: unknown[] }>(
    `/data/flights/airports/iatas/${encodeURIComponent(iataCode)}`,
    undefined,
    options,
  );
  return flattenList<Airport>(res.data, "airport")[0] ?? null;
}

/** GET /data/flights/airlines/iatas/{iataCode} — one airline by code. */
export async function getAirline(
  iataCode: string,
  options?: NuiteeOptions,
) {
  const res = await nuiteeGet<{ data: unknown[] }>(
    `/data/flights/airlines/iatas/${encodeURIComponent(iataCode)}`,
    undefined,
    options,
  );
  return flattenList<Airline>(res.data, "airline")[0] ?? null;
}

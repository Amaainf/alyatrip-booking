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
  origin?: string;
  destination?: string;
  departureDate?: string;
  arrivalDate?: string;
  [key: string]: unknown;
}

export interface FlightRate {
  offerId?: string;
  sessionId?: string;
  price?: FlightMoneyAmount;
  segments?: FlightSegment[];
  validatingAirline?: string;
  [key: string]: unknown;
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
  return nuiteePost<{ data: unknown[] }>("/flights/rates", params, options);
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

/** GET /data/flights/airports — search airports. */
export async function searchAirports(
  params: { q?: string; limit?: number } = {},
  options?: NuiteeOptions,
) {
  // The API wraps the list: { data: { airports: [...], count } }
  const res = await nuiteeGet<{ data: { airports: unknown[]; count?: number } }>(
    "/data/flights/airports/",
    params,
    options,
  );
  return { airports: res.data?.airports ?? [], count: res.data?.count ?? 0 };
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
  // The API wraps the list: { data: { airlines: [...] } }
  const res = await nuiteeGet<{ data: { airlines: unknown[] } }>(
    "/data/flights/airlines/",
    params,
    options,
  );
  return { airlines: res.data?.airlines ?? [] };
}

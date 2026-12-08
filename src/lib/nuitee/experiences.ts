/**
 * Experiences product — Experiences API (tours and activities).
 *
 * Flow: GET /experiences/tours → POST /experiences/tours/{id}/prebooks
 *       → POST /experiences/bookings
 */

import { nuiteeGet, nuiteePost } from "./client";
import type { NuiteeOptions } from "./client";

export interface Tour {
  id: string | number;
  name?: string;
  description?: string;
  price?: { amount?: number; currency?: string };
  location?: { latitude?: number; longitude?: number; city?: string; country?: string };
  pictures?: { url: string; caption?: string }[];
  rating?: number;
  reviewCount?: number;
  duration?: { value?: number; unit?: string };
  [key: string]: unknown;
}

export interface TourSearchParams {
  textSearch?: string;
  "location[latitude]"?: number;
  "location[longitude]"?: number;
  "location[radiusKm]"?: number;
  "dateRange[from]"?: string;
  "dateRange[to]"?: string;
  language?: string;
  currency?: string;
  limit?: number;
  offset?: number;
  sortBy?: string;
  sortDirection?: string;
}

export interface ExperiencePrebookResponse {
  prebookId: string;
  transactionId?: string;
  secretKey?: string;
  price?: number;
  currency?: string;
  [key: string]: unknown;
}

/** GET /experiences/tours — search tours. */
export async function searchTours(
  params: TourSearchParams,
  options?: NuiteeOptions,
) {
  return nuiteeGet<{ data: Tour[]; total?: number }>(
    "/experiences/tours",
    params as Record<string, string | number | boolean | undefined>,
    options,
  );
}

/** GET /experiences/tours/{id} — tour details. */
export async function getTour(
  id: string | number,
  params: { language?: string; currency?: string } = {},
  options?: NuiteeOptions,
) {
  return nuiteeGet<{ data: Tour }>(
    `/experiences/tours/${encodeURIComponent(String(id))}`,
    params,
    options,
  );
}

/** GET /experiences/tours/{id}/availability — availability for a date. */
export async function getTourAvailability(
  id: string | number,
  params: { date?: string; participants?: number; language?: string } = {},
  options?: NuiteeOptions,
) {
  return nuiteeGet<{ data: unknown }>(
    `/experiences/tours/${encodeURIComponent(String(id))}/availability`,
    params,
    options,
  );
}


/** spec: selection item — required: optionId, dateTime, price, participants */
export interface ExperienceSelection {
  optionId: number;
  dateTime: string;
  price: { amount?: number; currency?: string };
  participants: unknown[];
  questions?: Record<string, unknown>;
}

/** spec: traveler / billing — required: firstName, lastName, email, phoneNumber */
export interface ExperienceParty {
  firstName: string;
  lastName: string;
  email: string;
  phoneNumber: string;
  countryCode?: string;
}

/** GET /experiences/tours/{id}/reviews — tour reviews. */
export async function getTourReviews(
  id: string | number,
  params: { limit?: number; offset?: number; sortBy?: string; sortDirection?: string } = {},
  options?: NuiteeOptions,
) {
  return nuiteeGet<{ data: unknown }>(
    `/experiences/tours/${encodeURIComponent(String(id))}/reviews`,
    params,
    options,
  );
}

/** POST /experiences/tours/{id}/booking-options — available options/add-ons. */
export async function getTourBookingOptions(
  id: string | number,
  params: {
    /** spec: required */
    date: string;
    /** spec: required */
    participants: Record<string, unknown>;
    /** spec: required */
    currency: string;
    /** spec: required */
    language: string;
    addons?: string[];
  },
  options?: NuiteeOptions,
) {
  return nuiteePost<{ data: unknown }>(
    `/experiences/tours/${encodeURIComponent(String(id))}/booking-options`,
    params,
    options,
  );
}

/**
 * POST /experiences/tours/{id}/prebooks — checkout session.
 *
 * With usePaymentSdk: true the response carries the Stripe client secret.
 */
export async function prebookTour(
  id: string | number,
  params: {
    /** spec: required — optionId, dateTime, price, participants */
    selection: ExperienceSelection;
    /** spec: required */
    language: string;
    /** spec: required */
    currency: string;
    /** spec: required */
    usePaymentSdk: boolean;
    clientReferenceId?: string;
    voucherCode?: string;
    payment?: {
      descriptorSuffix?: string;
      paymentMethodConfiguration?: string;
    };
    includeCreditBalance?: boolean;
  },
  options?: NuiteeOptions,
) {
  return nuiteePost<{ data: ExperiencePrebookResponse }>(
    `/experiences/tours/${encodeURIComponent(String(id))}/prebooks`,
    params,
    options,
  );
}

/** POST /experiences/bookings — confirm the experience booking. */
export async function bookExperience(
  params: {
    prebookId: string;
    /** spec: required — firstName, lastName, email, phoneNumber */
    traveler: ExperienceParty;
    /** spec: required — firstName, lastName, email, phoneNumber */
    billing: ExperienceParty;
    /** spec: required */
    payment: Record<string, unknown>;
    customTags?: Record<string, string>;
  },
  options?: NuiteeOptions,
) {
  return nuiteePost<{ data: unknown }>(
    "/experiences/bookings",
    params,
    options,
  );
}

/** GET /experiences/bookings/{bookingId} — booking details. */
export async function getExperienceBooking(
  bookingId: string,
  options?: NuiteeOptions,
) {
  return nuiteeGet<{ data: unknown }>(
    `/experiences/bookings/${encodeURIComponent(bookingId)}`,
    undefined,
    options,
  );
}

/** GET /experiences/bookings/{bookingId}/cancel-preview — cancellation quote. */
export async function getExperienceCancelPreview(
  bookingId: string,
  options?: NuiteeOptions,
) {
  return nuiteeGet<{ data: unknown }>(
    `/experiences/bookings/${encodeURIComponent(bookingId)}/cancel-preview`,
    undefined,
    options,
  );
}

/** POST /experiences/bookings/{bookingId}/cancel — cancel a booking. */
export async function cancelExperienceBooking(
  bookingId: string,
  params: Record<string, unknown> = {},
  options?: NuiteeOptions,
) {
  return nuiteePost<{ data: unknown }>(
    `/experiences/bookings/${encodeURIComponent(bookingId)}/cancel`,
    params,
    options,
  );
}

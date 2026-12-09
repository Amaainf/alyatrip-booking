/**
 * Hotel product — Search, Booking and Hotel Data APIs.
 *
 * Structure note (verified against the v3.0 spec):
 * the `offerId` lives on `roomTypes[]`, not on the rate itself.
 * A rate sits inside a roomType: data[].roomTypes[].rates[]
 */

import { nuiteeFetch, nuiteeGet, nuiteePost } from "./client";
import type { NuiteeOptions } from "./client";

export interface Money {
  amount: number;
  currency: string;
}

export interface CancellationPolicy {
  cancelTime?: string;
  amount?: number;
  currency?: string;
  /** "amount" (fixed fee) or "percent" of the stay */
  type?: string;
  timezone?: string;
}
export interface Rate {
  rateId: string;
  occupancyNumber?: number;
  name: string;
  maxOccupancy?: number;
  adultCount?: number;
  childCount?: number;
  childrenAges?: number[];
  boardType?: string;
  boardName?: string;
  remarks?: string;
  priceType?: string;
  commission?: Money[];
  retailRate: {
    total?: Money[];
    suggestedSellingPrice?: Money[];
    initialPrice?: Money[];
    taxesAndFees?: {
      included?: boolean;
      description?: string;
      amount?: number;
      currency?: string;
    }[];
  };
  cancellationPolicies?: {
    cancelPolicyInfos?: CancellationPolicy[];
    hotelRemarks?: string[];
    refundableTag?: string;
  };
  paymentTypes?: string[];
  perks?: unknown[];
}

export interface RoomType {
  roomTypeId: string;
  /** spec: the offer identifier — lives here, not on the rate */
  offerId: string;
  supplier?: string;
  supplierId?: number;
  rates: Rate[];
  offerRetailRate?: { amount?: number; currency?: string };
  suggestedSellingPrice?: { amount?: number; currency?: string; source?: string };
  offerInitialPrice?: { amount?: number; currency?: string };
  priceType?: string;
  rateType?: string;
  paymentTypes?: string[];
  paymentSchedule?: string;
}

export interface HotelRatesResult {
  hotelId: string;
  roomTypes: RoomType[];
}

export interface HotelImage {
  url: string;
  urlHd?: string;
  caption?: string;
  order?: number;
  defaultImage?: boolean;
}

export interface HotelFacility {
  facilityId?: number;
  name?: string;
  group?: string | null;
  icon?: string | null;
}

export interface HotelRoom {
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
  bedTypes?: { quantity?: number; bedType?: string; bedSize?: string; id?: number }[];
  roomAmenities?: { amenitiesId?: number; name?: string }[];
}

export interface HotelPolicyAttributes {
  checkIn?: { from?: string; until?: string | null };
  checkOut?: { until?: string | null };
  minimumCheckInAge?: number | null;
  children?: { allowed?: boolean; cribAvailable?: boolean; cribFee?: unknown };
  pets?: { allowed?: boolean; fee?: unknown };
  deposit?: { required?: boolean | null; amount?: number | null; currency?: string | null };
  payment?: { cardsAccepted?: boolean; cashAccepted?: boolean | null };
  wifi?: { inRoom?: boolean; free?: boolean; feeAmount?: number | null };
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
    breakfastIncluded?: boolean | null;
  };
  houseRules?: string | null;
  cancellationTerms?: string | null;
}

export interface Hotel {
  id: string;
  name: string;
  hotelDescription?: string;
  markdownDescription?: string;
  hotelImportantInformation?: string;
  main_photo?: string;
  thumbnail?: string;
  videoUrl?: string;
  hotelImages?: HotelImage[];
  /** `hotelFacilities` is a flat list of names, `facilities` the same with ids */
  facilities?: HotelFacility[];
  hotelFacilities?: string[];
  rating?: number;
  reviewCount?: number;
  stars?: number;
  starRating?: number;
  currency?: string;
  address?: string;
  zip?: string;
  city?: string;
  country?: string;
  latitude?: number;
  longitude?: number;
  location?: { latitude?: number; longitude?: number };
  checkinCheckoutTimes?: {
    checkin_start?: string;
    checkin_end?: string;
    checkout?: string;
    instructions?: string[];
    special_instructions?: string;
  };
  policyAttributes?: HotelPolicyAttributes;
  policies?: unknown[];
  rooms?: HotelRoom[];
  chain?: string;
  hotelType?: string;
  phone?: string;
  email?: string;
  website?: string | null;
  parking?: string;
  petsAllowed?: boolean;
  childAllowed?: boolean;
  poi?: { name?: string; category?: string; distanceKm?: number }[];
}

export interface SearchHotelsParams {
  countryCode?: string;
  cityName?: string;
  hotelName?: string;
  offset?: number;
  limit?: number;
  longitude?: number;
  latitude?: number;
  radius?: number;
  aiSearch?: string;
  zip?: string;
  minRating?: number;
  minReviewsCount?: number;
  facilityIds?: string;
  hotelTypeIds?: string;
  chainIds?: string;
  starRating?: string;
  placeId?: string;
  hotelIds?: string;
  /** Hotel Data API — static content language (40+ supported) */
  language?: string;
}

/**
 * spec: POST /hotels/rates
 * required: occupancies, currency, guestNationality, checkin, checkout
 *
 * Either pass `hotelIds`, or a location filter (hotelName, countryCode,
 * cityName, latitude/longitude, placeId).
 */
export interface SearchRatesParams {
  checkin: string;
  checkout: string;
  occupancies: HotelOccupancy[];
  currency: string;
  guestNationality: string;
  hotelIds?: string[];
  timeout?: number;
  /** spec: single value ("BI") or comma-separated ("BI,HB") for OR logic */
  boardType?: string;
  refundableRatesOnly?: boolean;
  maxRatesPerHotel?: number;
  /** spec: array of facility ids */
  roomAmenities?: number[];
  roomAmenitiesFilter?: string;
  amenityFilterLogic?: string;
  /** spec: array of bed type ids */
  bedTypes?: string[];
  sort?: { sortField?: string; sortOrder?: string }[];
  roomMapping?: boolean;
  hotelName?: string;
  countryCode?: string;
  cityName?: string;
  latitude?: number;
  longitude?: number;
}

/** spec: occupancies[] item — required: adults */
export interface HotelOccupancy {
  adults: number;
  children?: number[];
}

export interface PrebookResponse {
  prebookId: string;
  /** only returned when usePaymentSdk is true */
  transactionId?: string;
  /** Stripe PaymentIntent client secret — sensitive */
  secretKey?: string;
  price?: number;
  currency?: string;
  status?: string;
}

export interface Addon {
  /** e.g. "uber" */
  addon?: string;
  value?: number;
  currency?: string;
  addonDetails?: {
    package_id?: string;
    destination_code?: string;
    start_date?: string;
    end_date?: string;
    region_id?: string;
    external_package_id?: string;
    adults?: number;
  };
}

/** spec: holder — required: firstName, lastName, email, phone */
export interface BookingHolder {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
}

/** spec: guests[] item — required: occupancyNumber, firstName, lastName, email */
export interface BookingGuest {
  occupancyNumber: number;
  firstName: string;
  lastName: string;
  email: string;
  phone?: string;
  remarks?: string;
}

/** spec: metadata — the guest's browser context, used for fraud checks */
export interface BookingMetadata {
  ip?: string;
  country?: string;
  language?: string;
  platform?: string;
  device_id?: string;
  user_agent?: string;
  utm_medium?: string;
  utm_source?: string;
  utm_campaign?: string;
}

export interface BookParams {
  prebookId: string;
  holder: BookingHolder;
  guests: BookingGuest[];
  clientReference?: string;
  metadata?: BookingMetadata;
  /** spec: up to 12 key/value labels persisted with the booking */
  customTags?: Record<string, string>;
  payment:
    | { method: "TRANSACTION_ID"; transactionId: string }
    | { method: "ACC_CREDIT_CARD" | "WALLET" | "CREDIT" }
    | { method: "CREDIT_CARD" | "CREDIT_CARD_SCHEDULED"; billingInfo: unknown };
}

export interface BookResponse {
  bookingId: string;
  status?: string;
  price?: number;
  currency?: string;
  payment?: { status?: string; transactionId?: string };
  [key: string]: unknown;
}

/** GET /data/hotels — search the hotel catalogue (Hotel Data API). */
export async function searchHotels(
  params: SearchHotelsParams,
  options?: NuiteeOptions,
) {
  return nuiteeGet<{ data: Hotel[]; hotelIds?: string[]; total?: number }>(
    "/data/hotels",
    params as Record<string, string | number | boolean | undefined>,
    options,
  );
}

/** GET /data/hotel — full content for one property. */
export async function getHotel(
  hotelId: string,
  params: { language?: string; timeout?: number } = {},
  options?: NuiteeOptions,
) {
  return nuiteeGet<{ data: Hotel }>(
    "/data/hotel",
    { hotelId, ...params },
    options,
  );
}

/** GET /data/reviews — the review feed for a property. */
export async function getHotelReviews(
  hotelId: string,
  params: { limit?: number; offset?: number; getSentiment?: boolean; language?: string } = {},
  options?: NuiteeOptions,
) {
  return nuiteeGet<{ data: unknown[] }>("/data/reviews", { hotelId, ...params }, options);
}

/** POST /hotels/rates — live availability and pricing. */
export async function searchHotelRates(
  params: SearchRatesParams,
  options?: NuiteeOptions,
) {
  return nuiteePost<{ data: HotelRatesResult[] }>(
    "/hotels/rates",
    params,
    options,
  );
}

/** POST /hotels/min-rates — cheapest rate per hotel. */
export async function searchMinRates(
  params: SearchRatesParams & { hotelIds: string[] },
  options?: NuiteeOptions,
) {
  return nuiteePost<{ data: unknown[] }>("/hotels/min-rates", params, options);
}

/**
 * POST /rates/prebook — create a checkout session.
 *
 * With usePaymentSdk: true the response also carries `transactionId` and
 * `secretKey` (the Stripe client secret). Persist all three before
 * redirecting the guest to the payment form.
 */
export async function prebookRate(
  params: {
    timeout?: number;
    includeCreditBalance?: boolean;
    offerId: string;
    usePaymentSdk?: boolean;
    voucherCode?: string;
    addons?: Addon[];
    bedTypeIds?: string[];
    payment?: {
      descriptorSuffix?: string;
      gateway?: "STRIPE";
      useOwnSecretKey?: boolean;
      paymentMethodConfiguration?: string;
    };
  },
  options?: NuiteeOptions,
) {
  const { timeout, includeCreditBalance, ...body } = params;
  return nuiteePost<{ data: PrebookResponse }>(
    "/rates/prebook",
    body,
    { ...options, host: "book", query: { timeout, includeCreditBalance } },
  );
}

/**
 * POST /rates/book — confirm the reservation.
 *
 * CREDIT_CARD and CREDIT_CARD_SCHEDULED must be sent to the PCI host
 * (https://pci-book.liteapi.travel); sending them to the main API returns
 * an "invalid payment method" error. The host is selected automatically
 * from the payment method.
 */
export async function bookRate(
  params: BookParams,
  options?: NuiteeOptions,
) {
  const method = params.payment.method;
  const needsPci =
    method === "CREDIT_CARD" || method === "CREDIT_CARD_SCHEDULED";

  return nuiteePost<{ data: BookResponse }>(
    "/rates/book",
    params,
    { ...options, pci: needsPci, host: needsPci ? "api" : "book" },
  );
}

/** GET /bookings/{bookingId} — booking details. */
export async function getBooking(
  bookingId: string,
  params: { timeout?: number } = {},
  options?: NuiteeOptions,
) {
  return nuiteeGet<{ data: unknown }>(
    `/bookings/${encodeURIComponent(bookingId)}`,
    { timeout: params.timeout },
    { ...options, host: "book" },
  );
}

/**
 * GET /bookings — list bookings by client reference, guest or custom tag.
 *
 * Note there are two list endpoints: `/bookings` filters by
 * clientReference / guestId / customTags, while `/bookings/` filters by
 * date range and status.
 */
export async function listBookings(
  params: {
    clientReference?: string;
    guestId?: string;
    customTags?: string;
    timeout?: number;
  } = {},
  options?: NuiteeOptions,
) {
  return nuiteeGet<{ data: unknown[] }>("/bookings", params, { ...options, host: "book" });
}

/** GET /bookings/ — list all bookings, filtered by date range and status. */
export async function listAllBookings(
  params: {
    startDate?: string;
    endDate?: string;
    bookingStartDate?: string;
    bookingEndDate?: string;
    status?: string;
    paymentStatus?: string;
    sandbox?: boolean;
    customTags?: string;
  } = {},
  options?: NuiteeOptions,
) {
  return nuiteeGet<{ data: unknown[] }>("/bookings/", params, { ...options, host: "book" });
}

/** GET /prebooks/{prebookId} — retrieve a prebook. */
export async function getPrebook(
  prebookId: string,
  params: { includeCreditBalance?: boolean } = {},
  options?: NuiteeOptions,
) {
  return nuiteeGet<{ data: unknown }>(
    `/prebooks/${encodeURIComponent(prebookId)}`,
    params,
    { ...options, host: "book" },
  );
}

/**
 * POST /bookings/{bookingId}/alternative-prebooks — amend the dates or
 * occupancies of a booking.
 */
export async function amendBookingDates(
  bookingId: string,
  params: Record<string, unknown>,
  options?: NuiteeOptions,
) {
  return nuiteePost<{ data: unknown }>(
    `/bookings/${encodeURIComponent(bookingId)}/alternative-prebooks`,
    params,
    { ...options, host: "book" },
  );
}

/** PUT /bookings/{bookingId}/amend — amend the holder or guest names. */
export async function amendBookingGuests(
  bookingId: string,
  params: Record<string, unknown>,
  options?: NuiteeOptions,
) {
  return nuiteeFetch<{ data: unknown }>(
    `/bookings/${encodeURIComponent(bookingId)}/amend`,
    { method: "PUT", body: JSON.stringify(params) },
    { ...options, host: "book" },
  );
}

/** PUT /bookings/{bookingId} — cancel a booking. */
export async function cancelBooking(
  bookingId: string,
  params: { timeout?: number } = {},
  options?: NuiteeOptions,
) {
  return nuiteeFetch<{ data: unknown }>(
    `/bookings/${encodeURIComponent(bookingId)}`,
    { method: "PUT", query: params },
    { ...options, host: "book" },
  );
}

/**
 * POST /rates/rebook — hard amendment.
 *
 * Cancels the previous reservation automatically and creates a new one.
 * The `payment` field is ignored on this endpoint.
 */
export async function rebookRate(
  params: {
    prebookId: string;
    existingBookingId: string;
    clientReference?: string;
    holder?: BookParams["holder"];
    guests?: BookParams["guests"];
    customTags?: Record<string, string>;
    trackingId?: string;
  },
  options?: NuiteeOptions,
) {
  return nuiteePost<{ data: BookResponse }>("/rates/rebook", params, { ...options, host: "book" });
}

/**
 * eSIM product — eSIMply API (v3.1.0).
 *
 * Standalone product, not a hotel add-on: browse the catalogue, create a
 * cart, submit the order, then track usage by ICCID.
 *
 * Access is gated by `users.esimply_access` on the account.
 * Use a sand_* key for the sandbox environment, prod_* for production.
 *
 * Paths (from the official spec):
 *   GET  /data/esimply/destinations
 *   GET  /data/esimply/destinations/{destinationCode}/packages
 *   GET  /data/esimply/regions
 *   GET  /data/esimply/regions/{regionId}/packages
 *   GET  /data/esimply/regions/{regionId}/countries
 *   POST /esimply/orders/cart
 *   POST /esimply/orders/submit
 *   GET  /esimply/orders
 *   POST /esimply/orders/submit-topup
 *   GET  /esimply/orders/topups/{iccid}
 *   GET  /esimply/orders/{iccid}
 *   GET  /esimply/usage/{iccid}
 */

import { nuiteeGet, nuiteePost } from "./client";
import type { NuiteeOptions } from "./client";

export interface EsimDestination {
  code: string;
  name?: string;
  country?: string;
  [key: string]: unknown;
}

export interface EsimPackage {
  id: string;
  externalId?: string;
  name?: string;
  dataAmount?: number;
  dataUnit?: string;
  durationDays?: number;
  price?: { amount?: number; currency?: string };
  [key: string]: unknown;
}

export interface EsimRegion {
  id: string;
  name?: string;
  [key: string]: unknown;
}

/** GET /data/esimply/destinations — browse destination countries. */
export async function listDestinations(
  params: { limit?: number; offset?: number; lang?: string } = {},
  options?: NuiteeOptions,
) {
  return nuiteeGet<{ data: EsimDestination[] }>(
    "/data/esimply/destinations",
    params,
    options,
  );
}

/** GET /data/esimply/destinations/{destinationCode}/packages — country plans. */
export async function listPackagesByDestination(
  destinationCode: string,
  params: { limit?: number; offset?: number; lang?: string } = {},
  options?: NuiteeOptions,
) {
  return nuiteeGet<{ data: EsimPackage[] }>(
    `/data/esimply/destinations/${encodeURIComponent(destinationCode)}/packages`,
    params,
    options,
  );
}

/** GET /data/esimply/regions — regional and global plans. */
export async function listRegions(
  params: { limit?: number; offset?: number; lang?: string } = {},
  options?: NuiteeOptions,
) {
  return nuiteeGet<{ data: EsimRegion[] }>("/data/esimply/regions", params, options);
}

/** GET /data/esimply/regions/{regionId}/packages — regional plans. */
export async function listPackagesByRegion(
  regionId: string,
  params: { limit?: number; offset?: number; lang?: string } = {},
  options?: NuiteeOptions,
) {
  return nuiteeGet<{ data: EsimPackage[] }>(
    `/data/esimply/regions/${encodeURIComponent(regionId)}/packages`,
    params,
    options,
  );
}

/** GET /data/esimply/regions/{regionId}/countries — countries in a region. */
export async function listRegionCountries(
  regionId: string,
  params: { limit?: number; offset?: number; lang?: string } = {},
  options?: NuiteeOptions,
) {
  return nuiteeGet<{ data: unknown[] }>(
    `/data/esimply/regions/${encodeURIComponent(regionId)}/countries`,
    params,
    options,
  );
}

/**
 * POST /esimply/orders/cart — hold a package for a travel window.
 *
 * Returns an opaque `cartKey`, required to submit the purchase.
 * Either destinationCode (country plan) or regionId + externalPackageId
 * (regional plan) — sending both, or externalPackageId with
 * destinationCode, is rejected.
 */
export async function createCart(
  params: {
    /** required */
    packageId: string;
    /** required */
    startDate: string;
    /** required */
    endDate: string;
    /** country plan — ISO2 code. Do not send with regionId or externalPackageId. */
    destinationCode?: string;
    /** regional plan — do not send with destinationCode. */
    regionId?: string;
    /** required with regionId, from /regions/{regionId}/packages */
    externalPackageId?: string;
    currency?: string;
  },
  options?: NuiteeOptions,
) {
  return nuiteePost<{ data: { cartKey: string; price?: number; currency?: string } }>(
    "/esimply/orders/cart",
    params,
    options,
  );
}

/**
 * POST /esimply/orders/submit — purchase the cart.
 *
 * The same cartKey can be reused safely to submit later.
 */
export async function submitOrder(
  params: {
    /** spec: required */
    cartKey: string;
    /** spec: required */
    endUserEmail: string;
    /** spec: required */
    endUserPhone: string;
    /** spec: required */
    endUserFirstName: string;
    /** spec: required */
    endUserLastName: string;
    clientReference?: string;
    payment?: Record<string, unknown>;
    usePaymentSdk?: boolean;
  },
  options?: NuiteeOptions,
) {
  return nuiteePost<{ data: { orderId?: string; iccid?: string; [k: string]: unknown } }>(
    "/esimply/orders/submit",
    params,
    options,
  );
}

/** GET /esimply/orders — order history. */
export async function listOrders(
  params: {
    destination?: string;
    startDate?: string;
    endDate?: string;
    clientReference?: string;
    limit?: number;
    offset?: number;
  } = {},
  options?: NuiteeOptions,
) {
  return nuiteeGet<{ data: unknown[] }>("/esimply/orders", params, options);
}

/** GET /esimply/orders/{iccid} — order details by ICCID. */
export async function getOrderByIccid(
  iccid: string,
  options?: NuiteeOptions,
) {
  return nuiteeGet<{ data: unknown }>(
    `/esimply/orders/${encodeURIComponent(iccid)}`,
    undefined,
    options,
  );
}

/** GET /esimply/usage/{iccid} — data consumption for an eSIM. */
export async function getDataUsage(
  iccid: string,
  options?: NuiteeOptions,
) {
  return nuiteeGet<{ data: unknown }>(
    `/esimply/usage/${encodeURIComponent(iccid)}`,
    undefined,
    options,
  );
}

/** POST /esimply/orders/submit-topup — add data to an existing eSIM. */
export async function submitTopup(
  params: {
    /** spec: required */
    iccid: string;
    /** spec: required */
    packageId: string;
    /** spec: required */
    externalPackageId: string;
    /** spec: required */
    endUserEmail: string;
    /** spec: required */
    endUserPhone: string;
    /** spec: required */
    endUserFirstName: string;
    /** spec: required */
    endUserLastName: string;
    destinationCode?: string;
    regionId?: string;
    clientReference?: string;
    payment?: Record<string, unknown>;
  },
  options?: NuiteeOptions,
) {
  return nuiteePost<{ data: unknown }>(
    "/esimply/orders/submit-topup",
    params,
    options,
  );
}

/** GET /esimply/orders/topups/{iccid} — top-up history. */
export async function listTopups(
  iccid: string,
  options?: NuiteeOptions,
) {
  return nuiteeGet<{ data: unknown[] }>(
    `/esimply/orders/topups/${encodeURIComponent(iccid)}`,
    undefined,
    options,
  );
}

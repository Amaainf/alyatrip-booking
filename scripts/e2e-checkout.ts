/**
 * End-to-end checkout test against a running server.
 *
 *   npx tsx scripts/e2e-checkout.ts
 *
 * Requires: a running server, a reachable database, and valid Nuitee keys.
 */

const BASE = process.env.SMOKE_BASE ?? "http://localhost:3225";
const API_KEY = process.env.LITEAPI_API_KEY;

async function nuitee<T>(
  path: string,
  init: RequestInit & { query?: Record<string, string | number> } = {},
): Promise<T> {
  const url = new URL(path.startsWith("http") ? path : `https://api.liteapi.travel/v3.0${path}`);
  if (init.query) {
    for (const [k, v] of Object.entries(init.query)) url.searchParams.set(k, String(v));
  }
  const res = await fetch(url, {
    ...init,
    headers: {
      "X-API-Key": API_KEY ?? "",
      "Content-Type": "application/json",
      ...(init.headers ?? {}),
    },
  });
  const text = await res.text();
  const parsed = text ? JSON.parse(text) : null;
  if (!res.ok) throw new Error(`Nuitee ${res.status}: ${text.slice(0, 200)}`);
  return parsed as T;
}

async function main() {
  console.log("1. Fetch rates for a hotel");
  const rates = await nuitee<{ data: { roomTypes: { offerId: string; rates: { name: string; retailRate: { total?: { amount: number; currency: string }[] } }[] }[] }[] }>(
    "/hotels/rates",
    {
      method: "POST",
      body: JSON.stringify({
        hotelIds: ["lpe2264"],
        checkin: "2026-12-15",
        checkout: "2026-12-18",
        occupancies: [{ adults: 2 }],
        currency: "EUR",
        guestNationality: "IT",
      }),
    },
  );

  const roomType = rates.data[0]?.roomTypes[0];
  if (!roomType) throw new Error("No availability in the sandbox for these dates");
  const offerId = roomType.offerId;
  console.log(`   offerId ${offerId.slice(0, 32)}…`);
  console.log(`   rate: ${roomType.rates[0]?.name}`);

  console.log("\n2. POST /api/checkout/prebook");
  const prebook = await fetch(`${BASE}/api/checkout/prebook`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ offerId, usePaymentSdk: true, currency: "EUR" }),
  });
  const prebookJson = await prebook.json();
  console.log(`   HTTP ${prebook.status}`);
  if (!prebook.ok) throw new Error(JSON.stringify(prebookJson));
  console.log(`   prebookId:     ${prebookJson.prebookId}`);
  console.log(`   transactionId: ${prebookJson.transactionId}`);
  console.log(`   secretKey:     ${prebookJson.secretKey?.slice(0, 26)}…`);
  console.log(`   price:         ${prebookJson.price} ${prebookJson.currency}`);

  console.log("\n3. Idempotency — same clientReference returns the same session");
  const clientReference = `e2e_${Date.now()}`;
  const first = await fetch(`${BASE}/api/checkout/prebook`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ offerId, usePaymentSdk: true, clientReference }),
  });
  const firstJson = await first.json();
  console.log(`   HTTP ${first.status} — reused: ${firstJson.reused === true}`);

  console.log("\n4. POST /api/checkout/book");
  const book = await fetch(`${BASE}/api/checkout/book`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      prebookId: prebookJson.prebookId,
      clientReference,
      holder: {
        firstName: "Alex",
        lastName: "Chen",
        email: "alex@example.com",
        phone: "+393331234567",
      },
      guests: [
        {
          occupancyNumber: 1,
          firstName: "Alex",
          lastName: "Chen",
          email: "alex@example.com",
        },
      ],
    }),
  });
  const bookJson = await book.json();
  console.log(`   HTTP ${book.status}`);
  console.log(`   ${JSON.stringify(bookJson).slice(0, 300)}`);

  console.log("\n5. POST /api/checkout/book again (duplicate)");
  const again = await fetch(`${BASE}/api/checkout/book`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      prebookId: prebookJson.prebookId,
      clientReference,
      holder: {
        firstName: "Alex",
        lastName: "Chen",
        email: "alex@example.com",
      },
      guests: [
        {
          occupancyNumber: 1,
          firstName: "Alex",
          lastName: "Chen",
          email: "alex@example.com",
        },
      ],
    }),
  });
  const againJson = await again.json();
  console.log(`   HTTP ${again.status}`);
  console.log(`   ${JSON.stringify(againJson).slice(0, 300)}`);
}

main().catch((err) => {
  console.error("FAILED:", err instanceof Error ? err.message : err);
  process.exit(1);
});

// Isolated module — the scripts share a global scope otherwise.
export {};

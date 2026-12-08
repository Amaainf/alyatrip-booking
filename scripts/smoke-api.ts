/**
 * Live test of the checkout flow through the API routes.
 * Requires a running server and a Postgres database.
 *
 * Run with: npx tsx scripts/smoke-api.ts
 */

const BASE = process.env.SMOKE_BASE ?? "http://localhost:3222";

async function main() {
  console.log("— GET /api/search/hotels —");
  const hotels = await fetch(
    `${BASE}/api/search/hotels?countryCode=IT&cityName=Rome&limit=3`,
  );
  const hotelJson = await hotels.json();
  if (!hotels.ok) throw new Error(JSON.stringify(hotelJson));
  console.log(`  HTTP ${hotels.status} — ${hotelJson.hotels.length} hotels`);
  for (const h of hotelJson.hotels) {
    console.log(`   · ${h.name} — ${h.rating} (${h.reviewCount} reviews)`);
  }

  console.log("\n— POST /api/checkout/prebook —");
  // A known-good offer from the Nuitee sandbox (Hotel Artemide, Rome).
  const offerId = process.env.SMOKE_OFFER_ID;
  if (!offerId) {
    console.log("  skipped — set SMOKE_OFFER_ID to run the prebook step");
    return;
  }

  const prebook = await fetch(`${BASE}/api/checkout/prebook`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ offerId, usePaymentSdk: true }),
  });
  const prebookJson = await prebook.json();
  console.log(`  HTTP ${prebook.status}`);
  console.log(`  prebookId:     ${prebookJson.prebookId}`);
  console.log(`  transactionId: ${prebookJson.transactionId}`);
  console.log(`  secretKey:     ${prebookJson.secretKey?.slice(0, 24)}…`);
  console.log(`  price:         ${prebookJson.price} ${prebookJson.currency}`);
  if (!prebook.ok) throw new Error(JSON.stringify(prebookJson));

  console.log("\n— POST /api/checkout/book (idempotency) —");
  const payload = {
    prebookId: prebookJson.prebookId,
    clientReference: `smoke_${Date.now()}`,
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
  };

  const book = await fetch(`${BASE}/api/checkout/book`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  const bookJson = await book.json();
  console.log(`  HTTP ${book.status}`);
  console.log(`  ${JSON.stringify(bookJson).slice(0, 220)}`);
}

main().catch((err) => {
  console.error("FAILED:", err instanceof Error ? err.message : err);
  process.exit(1);
});

// Isolated module — the scripts share a global scope otherwise.
export {};

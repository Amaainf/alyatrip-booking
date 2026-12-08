/**
 * Live smoke test against the Nuitee Connect API.
 * Run with: npx tsx scripts/smoke.ts
 */

import {
  searchHotels,
  searchHotelRates,
  prebookRate,
} from "../src/lib/nuitee/hotels";
import { listDestinations } from "../src/lib/nuitee/esimply";

async function main() {
  console.log("— Hotels: search Rome —");
  const hotels = await searchHotels({ countryCode: "IT", cityName: "Rome", limit: 3 });
  console.log(`  ${hotels.data.length} hotels, total ${hotels.total}`);
  for (const h of hotels.data) {
    console.log(`   · ${h.name} — rating ${h.rating} (${h.reviewCount})`);
    console.log(`     photo: ${h.main_photo}`);
  }

  console.log("\n— Hotels: rates —");
  const hotelIds = hotels.data.map((h) => h.id);
  const rates = await searchHotelRates({
    hotelIds,
    checkin: "2026-12-15",
    checkout: "2026-12-18",
    occupancies: [{ adults: 2 }],
    currency: "EUR",
    guestNationality: "IT",
  });

  for (const h of rates.data) {
    const rt = h.roomTypes?.[0];
    if (!rt) continue;
    const rate = rt.rates?.[0];
    console.log(`  hotel ${h.hotelId}: ${h.roomTypes?.length ?? 0} roomTypes`);
    console.log(`   offerId: ${rt.offerId.slice(0, 40)}…`);
    console.log(`   rate: ${rate?.name} | ${rate?.boardName}`);
    console.log(
      `   total: ${rate?.retailRate.total?.[0]?.amount} ${rate?.retailRate.total?.[0]?.currency}`,
    );
  }

  const withOffer = rates.data.find((h) => h.roomTypes?.[0]?.offerId);
  if (withOffer?.roomTypes?.[0]?.offerId) {
    console.log("\n— Hotels: prebook with payment SDK —");
    const prebook = await prebookRate({
      offerId: withOffer.roomTypes[0].offerId,
      usePaymentSdk: true,
    });
    console.log(`   prebookId:    ${prebook.data.prebookId}`);
    console.log(`   transactionId: ${prebook.data.transactionId}`);
    console.log(
      `   secretKey:    ${prebook.data.secretKey?.slice(0, 24)}… (sensitive)`,
    );
    console.log(`   price:        ${prebook.data.price} ${prebook.data.currency}`);
  }

  console.log("\n— eSIM: destinations —");
  try {
    const dest = await listDestinations({ limit: 5 });
    console.log(`  ${dest.data.length} destinations`);
    for (const d of dest.data) console.log(`   · ${d.code} ${d.name ?? ""}`);
  } catch (e) {
    console.log(
      `  skipped: ${e instanceof Error ? e.message : String(e)}`,
    );
    console.log("  (the eSIMply API requires users.esimply_access on the account)");
  }
}

main().catch((err) => {
  console.error("FAILED:", err instanceof Error ? err.message : err);
  process.exit(1);
});

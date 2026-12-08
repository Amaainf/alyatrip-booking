/**
 * Live smoke test against the Nuitee Connect API.
 *
 * Run with: npx tsx scripts/smoke.ts
 *
 * Requires LITEAPI_API_KEY in the environment.
 */

import { searchHotels, searchHotelRates } from "../src/lib/nuitee/hotels";
import { nuiteeGet } from "../src/lib/nuitee/client";
import {
  searchFlightRates,
  searchAirports,
  listAirlines,
} from "../src/lib/nuitee/flights";

interface FacilityRow {
  facility_id: number;
  facility: string;
}

async function main() {
  console.log("— Hotels: search Rome —");
  const hotels = await searchHotels({
    countryCode: "IT",
    cityName: "Rome",
    limit: 3,
  });
  console.log(`  ${hotels.data.length} hotels, total ${hotels.total}`);
  for (const h of hotels.data) {
    console.log(`   · ${h.name} — rating ${h.rating} (${h.reviewCount})`);
    console.log(`     photo: ${h.main_photo}`);
  }

  console.log("\n— Hotels: live rates —");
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
    const total = rate?.retailRate.total?.[0];
    console.log(`  hotel ${h.hotelId}: ${h.roomTypes?.length ?? 0} roomTypes`);
    console.log(`   offerId: ${rt.offerId.slice(0, 40)}…`);
    console.log(`   rate: ${rate?.name} | ${rate?.boardName}`);
    console.log(`   total: ${total?.amount} ${total?.currency}`);
    const cancel = rate?.cancellationPolicies?.cancelPolicyInfos?.[0];
    if (cancel) {
      console.log(
        `   cancellation: ${cancel.type} ${cancel.amount} ${cancel.currency} until ${cancel.cancelTime}`,
      );
    }
    console.log(`   refundableTag: ${rate?.cancellationPolicies?.refundableTag}`);
  }

  console.log("\n— Hotels: facilities —");
  const facilities = await nuiteeGet<{ data: FacilityRow[] }>(
    "/data/facilities",
    { language: "en" },
  );
  console.log(`  ${facilities.data.length} facilities`);
  for (const f of facilities.data.slice(0, 5)) {
    console.log(`   · ${f.facility_id} ${f.facility}`);
  }

  console.log("\n— Flights: PAR → ALG —");
  const flights = await searchFlightRates({
    legs: [{ origin: "PAR", destination: "ALG", date: "2027-01-07" }],
    adults: 2,
    currency: "EUR",
    country: "FR",
  });

  const data = flights.data as unknown as {
    journeys?: {
      cheapestOffer?: {
        offerId?: string;
        pricing?: { display?: { total?: number; currency?: string } };
      };
      segments?: {
        originCode?: string;
        destinationCode?: string;
        departureTime?: string;
        duration?: { minutes?: number };
        carrier?: { marketingCode?: string; marketingLogo?: string };
      }[];
    }[];
  }[];

  const journeys = data?.[0]?.journeys ?? [];
  console.log(`  ${journeys.length} journeys`);
  const first = journeys[0];
  if (first) {
    const seg = first.segments?.[0];
    console.log(
      `   ${seg?.originCode} → ${seg?.destinationCode} at ${seg?.departureTime} (${seg?.duration?.minutes} min)`,
    );
    console.log(
      `   carrier: ${seg?.carrier?.marketingCode} — logo ${seg?.carrier?.marketingLogo}`,
    );
    console.log(
      `   price: ${first.cheapestOffer?.pricing?.display?.total} ${first.cheapestOffer?.pricing?.display?.currency}`,
    );
  }

  console.log("\n— Flights: reference data —");
  const airports = await searchAirports({ q: "MRS", limit: 5 });
  console.log(`  airports: ${airports.airports.length}`);
  for (const a of airports.airports) {
    console.log(`   · ${a.iata} ${a.name} (${a.city})`);
  }

  const airlines = await listAirlines({ limit: 5 });
  console.log(`  airlines: ${airlines.airlines.length}`);
  for (const al of airlines.airlines) {
    console.log(`   · ${al.iata} ${al.name} — ${al.logo}`);
  }
}

main().catch((err) => {
  console.error("FAILED:", err instanceof Error ? err.message : err);
  process.exit(1);
});

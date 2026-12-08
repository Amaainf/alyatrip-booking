import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Search, CalendarCheck, Ban, Images, Webhook } from "lucide-react";
import HighlightedCode from "@/components/HighlightedCode";

export const metadata: Metadata = {
  title: "Code recipes",
  description:
    "Ready-to-use code snippets and step-by-step guides for common Nuitee Connect integration use cases.",
};

const SEARCH_NODE = `const liteApi = require('liteapi-node-sdk')(process.env.NUITEE_API_KEY);

async function main() {
  // 1. Resolve hotels in the destination
  const hotelsResponse = await liteApi.getHotels({
    countryCode: 'IT',
    cityName: 'Rome',
    limit: 100,
  });

  const hotels = hotelsResponse.data;
  if (!hotels?.length) throw new Error('No hotels found');

  // 2. Request live rates for those hotels
  const ratesResponse = await liteApi.getFullRates({
    hotelIds: hotels.map((h) => h.id),
    checkin: '2026-04-15',
    checkout: '2026-04-18',
    occupancies: [{ adults: 2, children: [] }],
    currency: 'EUR',
    guestNationality: 'IT',
    timeout: 10,
  });

  console.log(ratesResponse);
}

main().catch(console.error);`;

const SEARCH_PYTHON = `from liteapi import LiteApi
from datetime import datetime, timedelta

api = LiteApi(api_key)

# 1. Fetch a list of hotels in the destination
hotels_response = api.get_hotels(
    country_code="IT",
    city_name="Rome",
    limit=100,
)
hotels = hotels_response["data"]
if not hotels:
    raise Exception("No hotels found")

# 2. Fetch rates for the found hotels
checkin = (datetime.now() + timedelta(days=180)).strftime('%Y-%m-%d')
checkout = (datetime.now() + timedelta(days=181)).strftime('%Y-%m-%d')

rates_response = api.get_full_rates({
    "hotelIds": [h["id"] for h in hotels],
    "checkin": checkin,
    "checkout": checkout,
    "occupancies": [{"adults": 2}],
    "currency": "EUR",
    "guestNationality": "IT",
    "timeout": 10,
})
print(rates_response)`;

const BOOK_NODE = `// Step 1 — PREBOOK: validate the offer and get a prebookId
const prebook = await liteApi.prebookRate({
  offerId: 'offer_8fj2k9',
  usePaymentSdk: true,
});
const prebookId = prebook.prebookId;

// Step 2 — BOOK: confirm the reservation
const booking = await liteApi.bookRate({
  prebookId,
  holder: {
    firstName: 'Alex',
    lastName: 'Chen',
    email: 'alex@company.com',
    phone: '+393331234567',
  },
  guests: [
    {
      occupancyNumber: 1,
      firstName: 'Alex',
      lastName: 'Chen',
      email: 'alex@company.com',
    },
  ],
  payment: { method: 'credit_card' },
});

console.log('Booking confirmed:', booking.bookingId);`;

const CANCEL_NODE = `// Cancel a booking and inspect the refund
const cancellation = await liteApi.cancelBooking({
  bookingId: 'bk_12345',
});

console.log('Status:', cancellation.status);
console.log('Refund:', cancellation.refundAmount, cancellation.refundCurrency);`;

const CONTENT_NODE = `// Enrich search results with static content
const hotel = await liteApi.getHotelDetails({ hotelId: 'lp3803c' });

const card = {
  name: hotel.name,
  photo: hotel.photos?.[0]?.url,
  rating: hotel.rating,
  amenities: hotel.facilities?.slice(0, 5).map((f) => f.name),
};`;

const WEBHOOK_NODE = `import express from 'express';

const app = express();
app.use(express.json());

app.post('/webhooks/nuitee', (req, res) => {
  const event = req.body;

  switch (event.type) {
    case 'booking.book':
      // Reservation confirmed by the supplier
      console.log('Confirmed:', event.data.bookingId);
      break;
    case 'booking.cancel':
      console.log('Cancelled:', event.data.bookingId);
      break;
    default:
      break;
  }

  // Acknowledge quickly so the provider does not retry
  res.sendStatus(200);
});

app.listen(3000);`;

interface Recipe {
  id: string;
  icon: typeof Search;
  title: string;
  desc: string;
  steps: string[];
  langs: { label: string; code: string }[];
  href: string;
}

const RECIPES: Recipe[] = [
  {
    id: "search",
    icon: Search,
    title: "Search hotels and get live rates",
    desc: "Resolve a destination to hotel IDs, then request availability for your dates and occupancy. This is step one of every booking integration.",
    steps: [
      "Call GET /data/hotels with countryCode and cityName to get hotel IDs.",
      "Call POST /hotels/rates with those IDs, your dates, occupancies and currency.",
      "Merge the rate results with your cached hotel content and render.",
    ],
    langs: [
      { label: "Node.js", code: SEARCH_NODE },
      { label: "Python", code: SEARCH_PYTHON },
    ],
    href: "/docs/search/post-hotels-rates",
  },
  {
    id: "book",
    icon: CalendarCheck,
    title: "Prebook, then complete a booking",
    desc: "A booking is two calls. The prebook validates the rate and returns a prebookId; the book call confirms the reservation using that ID.",
    steps: [
      "Call POST /rates/prebook with the selected offerId from the search results.",
      "Store the returned prebookId — it expires, so complete the booking promptly.",
      "Call POST /rates/book with the prebookId, the holder, the guests and the payment method.",
    ],
    langs: [{ label: "Node.js", code: BOOK_NODE }],
    href: "/docs/booking/post-rates-prebook",
  },
  {
    id: "cancel",
    icon: Ban,
    title: "Cancel a booking and read the refund",
    desc: "Cancellation policies differ per rate. The response tells you whether the cancellation was accepted and how much is refunded.",
    steps: [
      "Call PUT /bookings/{bookingId} with the cancellation request.",
      "Read the status and refund fields from the response.",
      "Reflect the outcome in your own booking record.",
    ],
    langs: [{ label: "Node.js", code: CANCEL_NODE }],
    href: "/docs/booking/put-bookings-bookingid",
  },
  {
    id: "content",
    icon: Images,
    title: "Render hotel photos, amenities and ratings",
    desc: "Static content comes from the Hotel Data API and is worth caching — it changes far less often than prices.",
    steps: [
      "Call GET /data/hotels/{hotelId} for the property's photos, description and facilities.",
      "Call GET /data/reviews for the rating and review feed.",
      "Cache the content per hotel ID and refresh on a schedule.",
    ],
    langs: [{ label: "Node.js", code: CONTENT_NODE }],
    href: "/guides/hotel-content",
  },
  {
    id: "webhooks",
    icon: Webhook,
    title: "React to booking lifecycle events",
    desc: "Instead of polling, subscribe to webhooks. Nuitee Connect notifies you when a booking is confirmed, amended or cancelled.",
    steps: [
      "Configure your webhook endpoint in the Nuitee Connect dashboard.",
      "Handle booking.prebook, booking.book and booking.cancel events.",
      "Respond with HTTP 200 quickly so the provider does not retry the delivery.",
    ],
    langs: [{ label: "Node.js", code: WEBHOOK_NODE }],
    href: "/guides/webhooks",
  },
];

export default function RecipesPage() {
  return (
    <div className="mx-auto max-w-[1000px] px-4 py-12 sm:px-6 sm:py-16">
      <header className="max-w-2xl">
        <span className="inline-flex items-center gap-2 rounded-full border border-nc-200 bg-nc-50 px-3 py-1 text-[11.5px] font-medium text-nc-700">
          Code recipes
        </span>
        <h1 className="mt-4 text-[36px] leading-tight font-bold tracking-tight text-ink-950">
          Code recipes
        </h1>
        <p className="mt-3 text-[16px] leading-relaxed text-ink-500">
          Ready-to-use code snippets and step-by-step guides for common
          integration use cases. Each recipe is a complete, runnable scenario —
          copy it, swap in your key and go.
        </p>
      </header>

      <div className="mt-12 flex flex-col gap-14">
        {RECIPES.map((r, i) => (
          <section key={r.id} id={r.id} className="scroll-mt-20">
            <div className="flex flex-wrap items-start gap-4">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-nc-500 to-nc-700 text-white">
                <r.icon className="h-5 w-5" />
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2.5">
                  <span className="font-mono text-[12px] font-semibold text-ink-400">
                    {String(i + 1).padStart(2, "0")}
                  </span>
                  <h2 className="text-[22px] font-bold tracking-tight text-ink-900">
                    {r.title}
                  </h2>
                </div>
                <p className="mt-2 max-w-2xl text-[14.5px] leading-relaxed text-ink-500">
                  {r.desc}
                </p>
              </div>
            </div>

            <ol className="mt-5 flex flex-col gap-2.5 border-l-2 border-nc-100 pl-5">
              {r.steps.map((s) => (
                <li key={s} className="text-[14px] leading-relaxed text-ink-600">
                  {s}
                </li>
              ))}
            </ol>

            <div className="mt-6 grid gap-5 lg:grid-cols-2">
              {r.langs.map((l) => (
                <div key={l.label}>
                  <h3 className="mb-2.5 text-[13px] font-semibold text-ink-700">
                    {l.label}
                  </h3>
                  <HighlightedCode code={l.code} lang={l.label === "Python" ? "python" : "javascript"} label={l.label} />
                </div>
              ))}
            </div>

            <Link
              href={r.href}
              className="mt-5 inline-flex items-center gap-1.5 text-[13.5px] font-medium text-nc-700 hover:underline"
            >
              Read the full endpoint reference
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </section>
        ))}
      </div>
    </div>
  );
}

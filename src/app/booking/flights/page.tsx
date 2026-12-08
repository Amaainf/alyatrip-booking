import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Plane } from "lucide-react";
import FlightsDirectory from "@/components/booking/FlightsDirectory";

export const metadata: Metadata = {
  title: "Flights — live fares and instant confirmation",
  description:
    "Search flights across GDS, NDC and LCC inventory with live fares and instant e-ticket confirmation.",
};

export default function FlightsPage() {
  return (
    <div className="bk-section">
      <div className="max-w-3xl">
        <p className="bk-eyebrow">Flights</p>
        <h1 className="bk-heading mt-3">Fly with us</h1>
        <p className="bk-lede">
          Nuitee Connect aggregates real-time flight inventory from GDS, NDC and
          low-cost carriers into a single search — with instant confirmation and
          e-tickets.
        </p>
      </div>

      <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {[
          {
            title: "Every leg, every airline",
            body: "One search compares hundreds of carriers across your whole itinerary.",
          },
          {
            title: "Live fares",
            body: "Prices come straight from the airlines, with baggage and seat options included.",
          },
          {
            title: "Instant confirmation",
            body: "Your PNR and e-ticket are issued as soon as the payment goes through.",
          },
          {
            title: "Seat and baggage",
            body: "Select seats and bags during the booking flow, before you pay.",
          },
          {
            title: "Flexible dates",
            body: "The price matrix shows the cheapest days across a whole month.",
          },
          {
            title: "One checkout",
            body: "Add a hotel or an eSIM to your flight and confirm everything at once.",
          },
        ].map((f) => (
          <div key={f.title} className="bk-card p-6">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-ink-950 text-gold-400">
              <Plane className="h-4.5 w-4.5" />
            </span>
            <h2 className="mt-4 text-[15.5px] font-semibold text-ink-900">
              {f.title}
            </h2>
            <p className="mt-2 text-[13.5px] leading-relaxed text-ink-500">
              {f.body}
            </p>
          </div>
        ))}
      </div>

      <div className="mt-16 border-t border-ink-200 pt-12">
        <p className="bk-eyebrow">Reference data</p>
        <h2 className="bk-heading mt-3">Where we fly from</h2>
        <p className="bk-lede">
          Airports and airlines served by the Flights API — live from the
          reference endpoints.
        </p>
        <div className="mt-8">
          <FlightsDirectory />
        </div>
      </div>

      <div className="mt-12 rounded-2xl border border-ink-200 bg-white p-8 text-center">
        <h2 className="text-[20px] font-bold tracking-tight text-ink-950">
          Ready to fly?
        </h2>
        <p className="mx-auto mt-2 max-w-lg text-[14.5px] leading-relaxed text-ink-500">
          Tell us where you want to go and when — we will find the best fare
          across every carrier.
        </p>
        <Link
          href="/booking/flights/search"
          className="mt-5 inline-flex items-center gap-2 rounded-lg bg-ink-900 px-5 py-2.5 text-[14px] font-semibold text-white transition hover:bg-ink-800"
        >
          Search flights
          <ArrowRight className="h-4 w-4" />
        </Link>
      </div>
    </div>
  );
}

import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";

export const metadata: Metadata = {
  title: "About us",
  description:
    "AlyaTrip brings together hotels, flights, experiences and connectivity for travellers.",
};

export default function AboutPage() {
  return (
    <div className="bk-section">
      <div className="max-w-3xl">
        <p className="bk-eyebrow">About us</p>
        <h1 className="bk-heading mt-3">The story behind</h1>
        <p className="bk-lede">
          Discover the charm and journey that make every stay unique.
        </p>
      </div>

      <div className="mt-10 grid gap-10 lg:grid-cols-[1fr_1.1fr]">
        <div className="overflow-hidden rounded-2xl">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="https://static.cupid.travel/hotels/593208650.jpg"
            alt="AlyaTrip property"
            className="h-full min-h-[320px] w-full object-cover"
          />
        </div>

        <div className="flex flex-col justify-center">
          <p className="text-[15px] leading-relaxed text-ink-600">
            AlyaTrip began as a small retreat by the turquoise sea. What started
            as a seaside villa grew into a welcoming haven for travellers — now
            spanning hotels, flights, tours and connectivity in more than 85
            destinations.
          </p>
          <p className="mt-4 text-[15px] leading-relaxed text-ink-600">
            Every property and every journey is chosen the same way: live
            availability, honest rates, and a booking that confirms the moment
            you pay. No hidden fees, no waiting for a reply.
          </p>
          <p className="mt-6 text-[13px] font-semibold tracking-[0.1em] text-gold-600 uppercase">
            From $30 per night
          </p>
          <Link
            href="/booking/hotels"
            className="mt-6 inline-flex items-center gap-2 self-start rounded-lg bg-ink-900 px-6 py-3 text-[14px] font-semibold text-white transition hover:bg-ink-800"
          >
            See where you could stay
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>

      <div className="mt-16 grid gap-8 border-t border-ink-200 pt-12 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { value: "2M+", label: "Properties" },
          { value: "24/7", label: "Always available" },
          { value: "4.9", label: "Guest rating" },
          { value: "85+", label: "Countries" },
        ].map((s) => (
          <div key={s.label}>
            <p className="bk-stat-value">{s.value}</p>
            <p className="bk-stat-label">{s.label}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

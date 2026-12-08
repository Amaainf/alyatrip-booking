import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Plane, ShieldCheck, Sparkles, Utensils, Wifi } from "lucide-react";
import BookingHomeHero from "@/components/booking/BookingHomeHero";
import BookingWidget from "@/components/booking/BookingWidget";
import FeaturedHotels from "@/components/booking/FeaturedHotels";

export const metadata: Metadata = {
  title: "Hotels, flights, experiences & eSIM — AlyaTrip",
  description:
    "Book hotels, flights, tours and eSIM data plans with live availability, secure payment and instant confirmation.",
};

const STATS = [
  { value: "2M+", label: "Properties", desc: "Hotels around the world, with live content and photos." },
  { value: "24/7", label: "Always available", desc: "Our team is here to ensure your stay is seamless." },
  { value: "4.9", label: "Guest rating", desc: "Average review score across our partner properties." },
  { value: "85+", label: "Countries", desc: "eSIM data plans and travel products in 85+ destinations." },
];

const PRODUCTS = [
  {
    href: "/booking/hotels",
    icon: Sparkles,
    title: "Hotels",
    desc: "From boutique hideaways to five-star palaces — live rates and free cancellation on most stays.",
  },
  {
    href: "/booking/flights",
    icon: Plane,
    title: "Flights",
    desc: "Compare hundreds of airlines on every leg, with instant confirmation and e-tickets.",
  },
  {
    href: "/booking/experiences",
    icon: Utensils,
    title: "Experiences",
    desc: "Tours, tastings and day trips booked in minutes, with instant confirmation.",
  },
  {
    href: "/booking/esim",
    icon: Wifi,
    title: "eSIM data",
    desc: "Stay connected in 200+ destinations without swapping SIM cards.",
  },
];

export default function BookingHomePage() {
  return (
    <>
      <BookingHomeHero />
      <BookingWidget />

      {/* Story */}
      <section className="bk-section">
        <div className="bk-split">
          <div className="relative grid grid-cols-2 gap-4">
            <div className="space-y-4 pt-8">
              <div className="aspect-[3/4] overflow-hidden rounded-xl bg-ink-100">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="https://static.cupid.travel/hotels/228248916.jpg"
                  alt="Hotel"
                  loading="lazy"
                  className="h-full w-full object-cover"
                />
              </div>
              <div className="aspect-[4/3] overflow-hidden rounded-xl bg-ink-100">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="https://static.cupid.travel/hotels/593208650.jpg"
                  alt="Hotel"
                  loading="lazy"
                  className="h-full w-full object-cover"
                />
              </div>
            </div>
            <div className="space-y-4">
              <div className="aspect-[4/3] overflow-hidden rounded-xl bg-ink-100">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="https://static.cupid.travel/hotels/145518475.jpg"
                  alt="Hotel"
                  loading="lazy"
                  className="h-full w-full object-cover"
                />
              </div>
              <div className="aspect-[3/4] overflow-hidden rounded-xl bg-ink-100">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="https://static.cupid.travel/hotels/454429048.jpg"
                  alt="Hotel"
                  loading="lazy"
                  className="h-full w-full object-cover"
                />
              </div>
            </div>
          </div>

          <div>
            <p className="bk-eyebrow">About AlyaTrip</p>
            <h2 className="bk-heading mt-3">The Story Behind</h2>
            <p className="mt-4 text-[19px] font-medium text-ink-800">
              Discover the charm and journey that make every stay unique.
            </p>
            <p className="mt-4 text-[15px] leading-relaxed text-ink-600">
              AlyaTrip began as a small retreat by the turquoise sea. What
              started as a seaside villa grew into a welcoming haven for
              travellers — now spanning hotels, flights, tours and connectivity
              in more than 85 destinations.
            </p>
            <p className="mt-4 text-[15px] leading-relaxed text-ink-600">
              Every property and every journey is chosen the same way: live
              availability, honest rates, and a booking that confirms the
              moment you pay.
            </p>
            <p className="mt-6 text-[13px] font-semibold tracking-[0.1em] text-gold-600 uppercase">
              From $30 per night
            </p>
            <Link
              href="/booking/about"
              className="mt-6 inline-flex items-center gap-2 rounded-lg bg-ink-900 px-6 py-3 text-[14px] font-semibold text-white transition hover:bg-ink-800"
            >
              Read More
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </section>

      {/* Stats */}
      <section className="border-y border-ink-200 bg-sand-100">
        <div className="bk-section">
          <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
            {STATS.map((s) => (
              <div key={s.label}>
                <p className="bk-stat-label">{s.label}</p>
                <p className="bk-stat-value mt-2">{s.value}</p>
                <p className="mt-2.5 text-[13.5px] leading-relaxed text-ink-500">
                  {s.desc}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Products */}
      <section className="bk-section">
        <p className="bk-eyebrow">What we offer</p>
        <h2 className="bk-heading mt-3">One journey, every need</h2>
        <p className="bk-lede">
          Hotels, flights, experiences and connectivity — planned together,
          booked in one place.
        </p>

        <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {PRODUCTS.map((p) => (
            <Link
              key={p.href}
              href={p.href}
              className="bk-card group p-6"
            >
              <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-ink-950 text-gold-400">
                <p.icon className="h-5 w-5" />
              </span>
              <h3 className="mt-4 text-[16px] font-semibold text-ink-900">
                {p.title}
              </h3>
              <p className="mt-2 text-[13.5px] leading-relaxed text-ink-500">
                {p.desc}
              </p>
              <span className="mt-4 inline-flex items-center gap-1.5 text-[13px] font-semibold text-gold-600 transition group-hover:gap-2.5">
                Explore
                <ArrowRight className="h-3.5 w-3.5" />
              </span>
            </Link>
          ))}
        </div>
      </section>

      {/* Featured hotels */}
      <section className="border-t border-ink-200 bg-white">
        <div className="bk-section">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="bk-eyebrow">Our selection</p>
              <h2 className="bk-heading mt-3">Featured properties</h2>
            </div>
            <Link
              href="/booking/hotels"
              className="inline-flex items-center gap-1.5 text-[14px] font-semibold text-ink-700 transition hover:text-gold-600"
            >
              View all hotels
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <FeaturedHotels />
        </div>
      </section>

      {/* Add-ons */}
      <section className="bk-section">
        <div className="rounded-2xl bg-ink-950 p-10 text-center sm:p-14">
          <span className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-gold-500/15 text-gold-400">
            <ShieldCheck className="h-6 w-6" />
          </span>
          <h2 className="mt-5 text-[26px] leading-tight font-bold tracking-tight text-white sm:text-[32px]">
            Add a ride, a tour or some data
          </h2>
          <p className="mx-auto mt-3 max-w-xl text-[15.5px] leading-relaxed text-ink-300">
            Uber rides, airport transfers, guided tours and eSIM data plans can
            be added to any stay — one checkout, one confirmation.
          </p>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <Link href="/booking/esim" className="bk-cta">
              Browse eSIM plans
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="/booking/experiences"
              className="inline-flex items-center gap-2 rounded-lg border border-white/25 px-5 py-2.5 text-[14px] font-semibold text-white transition hover:bg-white/10"
            >
              Explore experiences
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}

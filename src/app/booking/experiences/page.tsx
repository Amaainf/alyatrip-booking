import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Utensils } from "lucide-react";
import ExperiencesList from "@/components/booking/ExperiencesList";

export const metadata: Metadata = {
  title: "Experiences — tours and activities",
  description:
    "Book tours, tastings and day trips with live availability and instant confirmation.",
};

export default function ExperiencesPage() {
  return (
    <div className="bk-section">
      <div className="max-w-3xl">
        <p className="bk-eyebrow">Experiences</p>
        <h1 className="bk-heading mt-3">Do more than sleep there</h1>
        <p className="bk-lede">
          Guided tours, tastings, day trips and private guides — booked in
          minutes, confirmed the moment you pay.
        </p>
      </div>

      <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {[
          {
            title: "Tours & tastings",
            body: "Food and wine walks, cooking classes and market visits in every city.",
          },
          {
            title: "Day trips",
            body: "Escape the city for a day — coast, mountains, ruins or countryside.",
          },
          {
            title: "Private guides",
            body: "A guide who knows the place, for groups that prefer it their way.",
          },
          {
            title: "Water & boat",
            body: "Sailing, diving, kayaking and beach clubs along the coast.",
          },
          {
            title: "Museums & culture",
            body: "Skip-the-line entries and behind-the-scenes access.",
          },
          {
            title: "Family friendly",
            body: "Activities built for children, with the right group sizes.",
          },
        ].map((f) => (
          <div key={f.title} className="bk-card p-6">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-ink-950 text-gold-400">
              <Utensils className="h-4.5 w-4.5" />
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
        <p className="bk-eyebrow">Browse</p>
        <h2 className="bk-heading mt-3">Tours you can book now</h2>
        <p className="bk-lede">
          Live availability from the Experiences API — filter by city or date on
          the search page.
        </p>
        <div className="mt-8">
          <ExperiencesList />
        </div>
      </div>

      <div className="mt-12 rounded-2xl border border-ink-200 bg-white p-8 text-center">
        <h2 className="text-[20px] font-bold tracking-tight text-ink-950">
          Find your next outing
        </h2>
        <p className="mx-auto mt-2 max-w-lg text-[14.5px] leading-relaxed text-ink-500">
          Search by city, activity or date.
        </p>
        <Link
          href="/booking/experiences/search"
          className="mt-5 inline-flex items-center gap-2 rounded-lg bg-ink-900 px-5 py-2.5 text-[14px] font-semibold text-white transition hover:bg-ink-800"
        >
          Search experiences
          <ArrowRight className="h-4 w-4" />
        </Link>
      </div>
    </div>
  );
}

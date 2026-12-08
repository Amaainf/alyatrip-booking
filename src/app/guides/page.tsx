import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Building2, Code2, CreditCard, Webhook } from "lucide-react";

export const metadata: Metadata = {
  title: "Guides",
  description:
    "Integration guides for Nuitee Connect — hotel content, code recipes, payments and webhooks.",
};

const GUIDES = [
  {
    href: "/guides/hotel-content",
    icon: Building2,
    title: "Hotel content",
    desc: "Retrieve hotel details like photos, amenities, ratings, and room information for your customers.",
    topics: ["Hotel details", "Photos", "Amenities", "Reviews", "Rooms"],
  },
  {
    href: "/guides/recipes",
    icon: Code2,
    title: "Code recipes",
    desc: "Ready-to-use code snippets and step-by-step guides for common integration use cases.",
    topics: ["Search", "Prebook & book", "Cancel", "Webhooks"],
  },
  {
    href: "/guides/payments",
    icon: CreditCard,
    title: "Payments & revenue",
    desc: "Charge the guest with your own payment provider, or use a credit line — then reconcile commissions.",
    topics: ["Payment methods", "Credit line", "Commission"],
  },
  {
    href: "/guides/webhooks",
    icon: Webhook,
    title: "Webhooks",
    desc: "Subscribe to the booking lifecycle and react to confirmation, amendment and cancellation events.",
    topics: ["booking.prebook", "booking.book", "booking.cancel"],
  },
];

export default function GuidesPage() {
  return (
    <div className="mx-auto max-w-[1100px] px-4 py-12 sm:px-6 sm:py-16">
      <header className="max-w-2xl">
        <span className="inline-flex items-center gap-2 rounded-full border border-nc-200 bg-nc-50 px-3 py-1 text-[11.5px] font-medium text-nc-700">
          Guides
        </span>
        <h1 className="mt-4 text-[36px] leading-tight font-bold tracking-tight text-ink-950">
          Integration guides
        </h1>
        <p className="mt-3 text-[16px] leading-relaxed text-ink-500">
          Step-by-step walkthroughs for the parts of Nuitee Connect that go
          beyond a single request: enriching results with hotel content, running
          the booking flow, handling payments and reacting to events.
        </p>
      </header>

      <div className="mt-10 grid gap-4 sm:grid-cols-2">
        {GUIDES.map((g) => (
          <Link
            key={g.href}
            href={g.href}
            className="group nc-card flex flex-col p-6 transition hover:-translate-y-0.5 hover:border-nc-200 hover:shadow-lg hover:shadow-ink-900/5"
          >
            <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-nc-500 to-nc-700 text-white">
              <g.icon className="h-5 w-5" />
            </span>
            <h2 className="mt-4 text-[17px] font-semibold text-ink-900">
              {g.title}
            </h2>
            <p className="mt-2 flex-1 text-[14px] leading-relaxed text-ink-500">
              {g.desc}
            </p>
            <div className="mt-4 flex flex-wrap gap-1.5">
              {g.topics.map((t) => (
                <span
                  key={t}
                  className="rounded bg-ink-100 px-2 py-0.5 font-mono text-[10.5px] text-ink-500"
                >
                  {t}
                </span>
              ))}
            </div>
            <span className="mt-4 inline-flex items-center gap-1.5 text-[13px] font-medium text-nc-700">
              Read the guide
              <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
            </span>
          </Link>
        ))}
      </div>
    </div>
  );
}

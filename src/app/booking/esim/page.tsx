import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Wifi } from "lucide-react";
import EsimCatalogue from "@/components/booking/EsimCatalogue";

export const metadata: Metadata = {
  title: "eSIM data plans",
  description:
    "Stay connected in 200+ destinations with eSIM data plans provisioned in real time.",
};

const PLANS = [
  { data: "1 GB", days: "7 days", price: "from $9" },
  { data: "5 GB", days: "30 days", price: "from $19" },
  { data: "10 GB", days: "30 days", price: "from $29" },
  { data: "Unlimited", days: "30 days", price: "from $49" },
];

export default function EsimPage() {
  return (
    <div className="bk-section">
      <div className="max-w-3xl">
        <p className="bk-eyebrow">eSIM</p>
        <h1 className="bk-heading mt-3">Stay connected, everywhere</h1>
        <p className="bk-lede">
          Data plans for more than 200 destinations. No SIM swap, no roaming
          fees — the plan is provisioned the moment you order it.
        </p>
      </div>

      <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {PLANS.map((p) => (
          <div key={p.data} className="bk-card p-6">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-ink-950 text-gold-400">
              <Wifi className="h-4.5 w-4.5" />
            </span>
            <h2 className="mt-4 text-[22px] font-bold tracking-tight text-ink-900">
              {p.data}
            </h2>
            <p className="mt-1 text-[13px] text-ink-500">{p.days}</p>
            <p className="mt-4 text-[16px] font-semibold text-gold-600">
              {p.price}
            </p>
          </div>
        ))}
      </div>

      <div className="mt-16 border-t border-ink-200 pt-12">
        <p className="bk-eyebrow">Catalogue</p>
        <h2 className="bk-heading mt-3">Where you can connect</h2>
        <p className="bk-lede">
          Destinations and regional plans, live from the eSIM API.
        </p>
        <div className="mt-8">
          <EsimCatalogue />
        </div>
      </div>

      <div className="mt-12 rounded-2xl border border-ink-200 bg-white p-8 text-center">
        <h2 className="text-[20px] font-bold tracking-tight text-ink-950">
          Pick your destination
        </h2>
        <p className="mx-auto mt-2 max-w-lg text-[14.5px] leading-relaxed text-ink-500">
          Country plans and regional plans, ready in seconds.
        </p>
        <Link
          href="/booking/esim/search"
          className="mt-5 inline-flex items-center gap-2 rounded-lg bg-ink-900 px-5 py-2.5 text-[14px] font-semibold text-white transition hover:bg-ink-800"
        >
          Browse destinations
          <ArrowRight className="h-4 w-4" />
        </Link>
      </div>
    </div>
  );
}

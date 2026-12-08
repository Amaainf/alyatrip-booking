import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Search } from "lucide-react";

export const metadata: Metadata = {
  title: "Manage your booking",
  description: "Retrieve a reservation with its booking reference.",
};

export default function ManagePage() {
  return (
    <div className="bk-section">
      <div className="mx-auto max-w-xl text-center">
        <span className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-ink-950 text-gold-400">
          <Search className="h-5 w-5" />
        </span>
        <h1 className="bk-heading mt-5">Manage your booking</h1>
        <p className="mt-3 text-[15px] leading-relaxed text-ink-500">
          Enter the booking reference from your confirmation email to see the
          status of your reservation.
        </p>

        <div className="mt-8 flex flex-col gap-3 rounded-xl border border-ink-200 bg-white p-4 text-left sm:flex-row">
          <input
            placeholder="Booking reference (e.g. bk_123456)"
            className="flex-1 rounded-lg border border-ink-200 px-4 py-3 text-[15px] text-ink-900 outline-none transition focus:border-nc-400 focus:ring-2 focus:ring-nc-100"
          />
          <button
            type="button"
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-ink-900 px-6 py-3 text-[14px] font-semibold text-white transition hover:bg-ink-800"
          >
            Find booking
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>

        <Link
          href="/booking/contact"
          className="mt-6 inline-block text-[13.5px] font-medium text-ink-500 transition hover:text-nc-700"
        >
          Cannot find your reference? Contact us
        </Link>
      </div>
    </div>
  );
}

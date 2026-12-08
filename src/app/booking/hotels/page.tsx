import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import HotelSearch from "@/components/booking/HotelSearch";

export const metadata: Metadata = {
  title: "Hotels — live availability",
  description:
    "Search hotels with live availability and rates from millions of properties worldwide.",
};

export default function HotelsPage() {
  return (
    <div className="mx-auto max-w-[1100px] px-4 py-10 sm:px-6 sm:py-14">
      <Link
        href="/booking"
        className="inline-flex items-center gap-1.5 text-[13px] text-ink-500 transition hover:text-nc-700"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Back
      </Link>

      <h1 className="mt-4 text-[32px] leading-tight font-bold tracking-tight text-ink-950">
        Hotels
      </h1>
      <p className="mt-2 max-w-2xl text-[15px] leading-relaxed text-ink-500">
        Search by city and see live availability, ratings and photos for every
        property.
      </p>

      <div className="mt-8">
        <HotelSearch />
      </div>
    </div>
  );
}

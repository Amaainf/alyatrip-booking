import type { Metadata } from "next";
import { Suspense } from "react";
import HotelResults from "@/components/booking/HotelResults";

export const metadata: Metadata = {
  title: "Hotels — live availability",
  description:
    "Search hotels with live availability and rates from millions of properties worldwide.",
};

export default function HotelsPage() {
  return (
    <div>
      <Suspense fallback={<ResultsSkeleton />}>
        <HotelResults />
      </Suspense>
    </div>
  );
}

function ResultsSkeleton() {
  return (
    <div className="bk-section">
      <div className="animate-pulse space-y-4">
        <div className="h-14 rounded-xl bg-ink-100" />
        <div className="h-32 rounded-xl bg-ink-100" />
        <div className="h-32 rounded-xl bg-ink-100" />
      </div>
    </div>
  );
}

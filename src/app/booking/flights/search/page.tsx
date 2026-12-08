import type { Metadata } from "next";
import { Suspense } from "react";
import FlightsResults from "@/components/booking/FlightsResults";

export const metadata: Metadata = {
  title: "Flight results",
  description: "Live fares and itineraries for your route.",
};

export default function FlightsSearchPage() {
  return (
    <div>
      <Suspense fallback={<Skeleton />}>
        <FlightsResults />
      </Suspense>
    </div>
  );
}

function Skeleton() {
  return (
    <div className="bk-section">
      <div className="animate-pulse space-y-4">
        <div className="h-14 rounded-xl bg-ink-100" />
        <div className="h-28 rounded-xl bg-ink-100" />
        <div className="h-28 rounded-xl bg-ink-100" />
      </div>
    </div>
  );
}

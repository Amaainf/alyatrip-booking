import type { Metadata } from "next";
import { Suspense } from "react";
import FlightConfirmation from "@/components/booking/FlightConfirmation";

export const metadata: Metadata = {
  title: "Flight confirmed",
  description: "Stripe payment result and flight ticket.",
};

export default function FlightConfirmationPage() {
  return (
    <Suspense fallback={<p className="px-4 py-16 text-center text-ink-500">Confirmation…</p>}>
      <FlightConfirmation />
    </Suspense>
  );
}

import type { Metadata } from "next";
import { Suspense } from "react";
import HotelConfirmation from "@/components/booking/HotelConfirmation";

export const metadata: Metadata = {
  title: "Hotel confirmed",
  description: "Stripe payment result and hotel booking.",
};

export default function ConfirmationPage() {
  return (
    <Suspense fallback={<p className="px-4 py-16 text-center text-ink-500">Confirmation…</p>}>
      <HotelConfirmation />
    </Suspense>
  );
}

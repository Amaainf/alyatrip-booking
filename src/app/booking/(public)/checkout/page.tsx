import type { Metadata } from "next";
import { Suspense } from "react";
import CheckoutClient from "@/components/booking/CheckoutClient";

export const metadata: Metadata = {
  title: "Checkout",
  description: "Complete your booking and pay securely.",
};

export default async function CheckoutPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const get = (k: string) => {
    const v = params[k];
    return typeof v === "string" ? v : undefined;
  };

  return (
    <div className="mx-auto max-w-[900px] px-4 py-10 sm:px-6 sm:py-14">
      <Suspense fallback={<CheckoutSkeleton />}>
        <CheckoutClient
          offerId={get("offerId") ?? ""}
          hotelId={get("hotelId") ?? ""}
          rateId={get("rateId") ?? ""}
        />
      </Suspense>
    </div>
  );
}

function CheckoutSkeleton() {
  return (
    <div className="animate-pulse">
      <div className="h-8 w-48 rounded-lg bg-ink-100" />
      <div className="mt-6 h-64 rounded-xl bg-ink-100" />
    </div>
  );
}

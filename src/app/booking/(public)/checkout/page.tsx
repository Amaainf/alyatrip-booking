import type { Metadata } from "next";
import { Suspense } from "react";
import CheckoutClient from "@/components/booking/CheckoutClient";
import { TravelBrandLoader } from "@/components/booking/TravelBrandLoader";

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
    <div className="mx-auto max-w-[980px] px-4 py-10 sm:px-6 sm:py-14">
      <Suspense
        fallback={
          <TravelBrandLoader
            variant="full"
            mode="mixed"
            title="Préparation du paiement"
            subtitle="Connexion sécurisée Alya Dev Trip Connector · Stripe · Visa · Mastercard…"
          />
        }
      >
        <CheckoutClient
          offerId={get("offerId") ?? ""}
          hotelId={get("hotelId") ?? ""}
          rateId={get("rateId") ?? ""}
        />
      </Suspense>
    </div>
  );
}

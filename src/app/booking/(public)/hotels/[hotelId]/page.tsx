import type { Metadata } from "next";
import { Suspense } from "react";
import HotelDetail from "@/components/booking/HotelDetail";
import { TravelBrandLoader } from "@/components/booking/TravelBrandLoader";

export const metadata: Metadata = {
  title: "Hotel details",
  description: "Live availability, rates and photos for this property.",
};

export default async function HotelPage({
  params,
}: {
  params: Promise<{ hotelId: string }>;
}) {
  const { hotelId } = await params;

  return (
    <div className="mx-auto max-w-[1100px] px-4 py-10 sm:px-6 sm:py-14">
      <Suspense
        fallback={
          <TravelBrandLoader
            variant="compact"
            mode="hotels"
            title="Chargement de l'établissement"
            subtitle="Booking.com · Agoda · Tripadvisor · compagnies aériennes partenaires…"
          />
        }
      >
        <HotelDetail hotelId={hotelId} />
      </Suspense>
    </div>
  );
}

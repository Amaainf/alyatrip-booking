import type { Metadata } from "next";
import { Suspense } from "react";
import HotelDetail from "@/components/booking/HotelDetail";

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
      <Suspense fallback={<p className="text-[14px] text-ink-500">Chargement…</p>}>
        <HotelDetail hotelId={hotelId} />
      </Suspense>
    </div>
  );
}

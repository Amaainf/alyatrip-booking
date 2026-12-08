"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  BedDouble,
  Loader2,
  MapPin,
  Star,
  Users,
} from "lucide-react";

interface Rate {
  rateId: string;
  name: string;
  boardName: string;
  retailRate: { total?: { amount: number; currency: string }[] };
  cancellationPolicies?: {
    cancelPolicyInfos?: { cancelTime: string; amount: number; currency: string }[];
    refundableTag?: string;
  };
}

interface RoomType {
  offerId: string;
  rates: Rate[];
}

interface HotelDetailData {
  id: string;
  name: string;
  rating?: number;
  reviewCount?: number;
  stars?: number;
  main_photo?: string;
  hotelImages?: { url: string; caption?: string }[];
  videoUrl?: string;
  address?: string;
  city?: string;
  country?: string;
  hotelDescription?: string;
}

export default function HotelDetail({ hotelId }: { hotelId: string }) {
  const router = useRouter();

  const [hotel, setHotel] = useState<HotelDetailData | null>(null);
  const [roomTypes, setRoomTypes] = useState<RoomType[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      setLoading(true);
      setError(null);

      // Dates: tomorrow → +3 days, so the sandbox has inventory.
      const checkin = new Date(Date.now() + 86400000 * 30)
        .toISOString()
        .slice(0, 10);
      const checkout = new Date(Date.now() + 86400000 * 33)
        .toISOString()
        .slice(0, 10);

      try {
        const detailRes = await fetch(
          `/api/hotels/${encodeURIComponent(hotelId)}`,
        );
        const detailJson = await detailRes.json();
        if (!detailRes.ok) throw new Error(detailJson.message ?? "Failed");

        const ratesRes = await fetch("/api/search/hotels/rates", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            hotelIds: [hotelId],
            checkin,
            checkout,
            occupancies: [{ adults: 2 }],
            currency: "EUR",
            guestNationality: "IT",
          }),
        });
        const ratesJson = await ratesRes.json();

        if (cancelled) return;

        setHotel(detailJson.hotel ?? detailJson);
        setRoomTypes(ratesJson.roomTypes ?? ratesJson.data?.[0]?.roomTypes ?? []);
        if (ratesJson.error) {
          setError(ratesJson.message ?? "No availability for these dates");
        }
      } catch (e) {
        if (!cancelled) {
          setError(e instanceof Error ? e.message : "Failed to load");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    load();
    return () => {
      cancelled = true;
    };
  }, [hotelId]);

  if (loading) {
    return (
      <div className="flex items-center justify-center gap-2 py-20 text-[14px] text-ink-500">
        <Loader2 className="h-4 w-4 animate-spin" />
        Loading…
      </div>
    );
  }

  return (
    <div>
      <button
        type="button"
        onClick={() => router.back()}
        className="inline-flex items-center gap-1.5 text-[13px] text-ink-500 transition hover:text-nc-700"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Back
      </button>

      {hotel ? (
        <>
          <div className="mt-4 overflow-hidden rounded-2xl border border-ink-200 bg-white">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={hotel.main_photo ?? ""}
              alt={hotel.name}
              className="aspect-[21/9] w-full object-cover"
            />
          </div>

          <div className="mt-5 flex flex-wrap items-start justify-between gap-4">
            <div>
              <h1 className="text-[28px] leading-tight font-bold tracking-tight text-ink-950">
                {hotel.name}
              </h1>
              <p className="mt-2 flex flex-wrap items-center gap-3 text-[13.5px] text-ink-500">
                {hotel.rating ? (
                  <span className="flex items-center gap-1.5">
                    <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                    {hotel.rating}
                    <span className="text-ink-400">
                      ({hotel.reviewCount?.toLocaleString()} reviews)
                    </span>
                  </span>
                ) : null}
                {hotel.stars ? (
                  <span className="text-ink-400">{hotel.stars}-star</span>
                ) : null}
                <span className="flex items-center gap-1.5">
                  <MapPin className="h-3.5 w-3.5 text-ink-400" />
                  {hotel.address}, {hotel.city}
                </span>
              </p>
            </div>
          </div>

          {hotel.hotelDescription ? (
            <p className="mt-4 max-w-3xl text-[14.5px] leading-relaxed text-ink-600">
              {hotel.hotelDescription.replace(/<[^>]*>/g, "")}
            </p>
          ) : null}
        </>
      ) : null}

      <h2 className="mt-10 text-[19px] font-semibold tracking-tight text-ink-900">
        Available rooms
      </h2>

      {error ? (
        <p className="mt-4 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-[13.5px] text-amber-800">
          {error}
        </p>
      ) : null}

      <div className="mt-4 flex flex-col gap-3">
        {roomTypes.slice(0, 8).map((rt, i) => {
          const rate = rt.rates?.[0];
          if (!rate) return null;
          const total = rate.retailRate.total?.[0];
          const cancel = rate.cancellationPolicies?.cancelPolicyInfos?.[0];

          return (
            <div
              key={`${rt.offerId}-${i}`}
              className="flex flex-wrap items-center gap-4 rounded-xl border border-ink-200 bg-white p-4"
            >
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-nc-50 text-nc-700">
                <BedDouble className="h-5 w-5" />
              </span>

              <div className="min-w-0 flex-1">
                <h3 className="text-[14.5px] font-semibold text-ink-900">
                  {rate.name}
                </h3>
                <p className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[12.5px] text-ink-500">
                  <span className="flex items-center gap-1">
                    <Users className="h-3 w-3" />
                    {rate.rateId ? "Max 2 guests" : ""}
                  </span>
                  {rate.boardName ? <span>{rate.boardName}</span> : null}
                  {cancel ? (
                    <span className="text-ink-400">
                      Free cancellation until {cancel.cancelTime}
                    </span>
                  ) : null}
                </p>
              </div>

              {total ? (
                <div className="text-right">
                  <div className="text-[20px] font-bold text-ink-950">
                    {total.amount} {total.currency}
                  </div>
                  <div className="text-[11.5px] text-ink-400">total, 3 nights</div>
                </div>
              ) : null}

              <button
                type="button"
                onClick={() =>
                  router.push(
                    `/booking/checkout?offerId=${encodeURIComponent(rt.offerId)}&hotelId=${encodeURIComponent(hotelId)}&rateId=${encodeURIComponent(rate.rateId)}`,
                  )
                }
                className="rounded-lg bg-nc-900 px-5 py-2.5 text-[13.5px] font-medium text-white transition hover:bg-nc-800"
              >
                Book
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}

"use client";

import { useEffect, useState } from "react";
import { AlertCircle, Loader2, ShieldCheck } from "lucide-react";
import CheckoutForm from "@/components/checkout/CheckoutForm";

interface Props {
  offerId: string;
  hotelId: string;
  rateId: string;
}

interface PrebookData {
  prebookId: string;
  transactionId?: string;
  secretKey?: string;
  price?: number;
  currency?: string;
}

export default function CheckoutClient({ offerId, hotelId, rateId }: Props) {
  const [data, setData] = useState<PrebookData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [clientReference, setClientReference] = useState<string>("");

  useEffect(() => {
    let cancelled = false;

    async function prebook() {
      if (!offerId) {
        setError("No offer selected.");
        setLoading(false);
        return;
      }

      // A stable client reference makes the booking idempotent.
      const ref = `bk_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;
      setClientReference(ref);

      try {
        const res = await fetch("/api/checkout/prebook", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            offerId,
            hotelId,
            rateId,
            clientReference: ref,
            usePaymentSdk: true,
          }),
        });
        const json = await res.json();

        if (cancelled) return;

        if (!res.ok) {
          setError(
            json.noAvailability
              ? "This rate is no longer available. Please pick another one."
              : (json.message ?? "Could not start the checkout."),
          );
          return;
        }

        setData(json);
      } catch {
        if (!cancelled) setError("Network error — please try again.");
      } finally {
        // Always clear the spinner: guarding this on `cancelled` leaves the
        // page stuck on a loader when the effect is torn down.
        setLoading(false);
      }
    }

    prebook();
    return () => {
      cancelled = true;
    };
  }, [offerId, hotelId, rateId]);

  return (
    <div>
      <h1 className="text-[28px] leading-tight font-bold tracking-tight text-ink-950">
        Complete your booking
      </h1>
      <p className="mt-2 text-[14.5px] leading-relaxed text-ink-500">
        Your rate is held while you pay. The reservation is confirmed as soon
        as the payment goes through.
      </p>

      {loading ? (
        <div className="mt-8 flex items-center gap-2 rounded-xl border border-ink-200 bg-white px-5 py-6 text-[14px] text-ink-500">
          <Loader2 className="h-4 w-4 animate-spin" />
          Holding your rate…
        </div>
      ) : null}

      {error ? (
        <div className="mt-8 flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-5 py-4 text-[13.5px] text-rose-700">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      ) : null}

      {data ? (
        <div className="mt-8 grid gap-6 lg:grid-cols-[1fr_320px]">
          <div className="rounded-xl border border-ink-200 bg-white p-6">
            <h2 className="text-[15px] font-semibold text-ink-900">
              Payment
            </h2>
            <p className="mt-1 mb-5 flex items-center gap-1.5 text-[12.5px] text-ink-500">
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
              Processed by Nuitee Connect via Stripe
            </p>

            {data.secretKey ? (
              <CheckoutForm
                clientSecret={data.secretKey}
                returnUrl={`/booking/confirmation?prebookId=${encodeURIComponent(data.prebookId)}&clientReference=${encodeURIComponent(clientReference)}`}
              />
            ) : (
              <p className="text-[13.5px] text-ink-500">
                The payment session could not be created. Please try again.
              </p>
            )}
          </div>

          <aside className="rounded-xl border border-ink-200 bg-ink-50/60 p-5 h-fit">
            <h2 className="text-[14px] font-semibold text-ink-900">Summary</h2>
            <dl className="mt-3 flex flex-col gap-2.5 text-[13px]">
              <div className="flex justify-between gap-3">
                <dt className="text-ink-500">Hotel</dt>
                <dd className="truncate font-mono text-[11.5px] text-ink-600">
                  {hotelId || "—"}
                </dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-ink-500">Rate</dt>
                <dd className="truncate font-mono text-[11.5px] text-ink-600">
                  {rateId || "—"}
                </dd>
              </div>
              <div className="flex justify-between gap-3 border-t border-ink-200 pt-2.5">
                <dt className="text-ink-500">Total</dt>
                <dd className="text-[15px] font-bold text-ink-950">
                  {data.price} {data.currency}
                </dd>
              </div>
            </dl>
          </aside>
        </div>
      ) : null}
    </div>
  );
}

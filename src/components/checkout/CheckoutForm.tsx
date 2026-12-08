"use client";

import { useState } from "react";
import { loadStripe } from "@stripe/stripe-js";
import {
  Elements,
  PaymentElement,
  useElements,
  useStripe,
} from "@stripe/react-stripe-js";
import { AlertCircle, Loader2, Lock } from "lucide-react";

/**
 * The Stripe publishable key comes from Nuitee Connect (dashboard → API Keys).
 * It is public by design and must match the environment of the API key:
 * pk_test_ with a sand_ API key, pk_live_ with a prod_ API key.
 */
const publishableKey = process.env.NEXT_PUBLIC_LITEAPI_STRIPE_PUBLISHABLE_KEY ?? "";

const stripePromise = publishableKey
  ? loadStripe(publishableKey)
  : null;

interface Props {
  /** Stripe client secret returned by the prebook call */
  clientSecret: string;
  /** Where Stripe redirects after a successful payment */
  returnUrl: string;
}

export default function CheckoutForm({ clientSecret, returnUrl }: Props) {
  if (!stripePromise) {
    return (
      <div className="rounded-xl border border-amber-200 bg-amber-50 p-5">
        <div className="flex items-start gap-3">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
          <div>
            <h3 className="text-[14px] font-semibold text-ink-900">
              Stripe publishable key missing
            </h3>
            <p className="mt-1 text-[13px] leading-relaxed text-ink-600">
              Set{" "}
              <code className="rounded bg-white px-1 py-0.5 font-mono text-[12px]">
                NEXT_PUBLIC_LITEAPI_STRIPE_PUBLISHABLE_KEY
              </code>{" "}
              in your environment. Copy it from{" "}
              <a
                href="https://connect.nuitee.com/apikeys"
                target="_blank"
                rel="noreferrer"
                className="underline"
              >
                connect.nuitee.com/apikeys
              </a>
              .
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <Elements
      stripe={stripePromise}
      options={{
        clientSecret,
        appearance: {
          theme: "stripe",
          variables: {
            colorPrimary: "#1c0847",
            colorBackground: "#ffffff",
            borderRadius: "8px",
          },
        },
      }}
    >
      <PaymentForm returnUrl={returnUrl} />
    </Elements>
  );
}

function PaymentForm({ returnUrl }: { returnUrl: string }) {
  const stripe = useStripe();
  const elements = useElements();
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (!stripe || !elements) return;

    setSubmitting(true);
    setError(null);

    const { error: stripeError } = await stripe.confirmPayment({
      elements,
      confirmParams: {
        return_url: returnUrl,
      },
    });

    // Only runs on an immediate failure — otherwise the browser redirects.
    if (stripeError) {
      setError(stripeError.message ?? "Payment failed");
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      <PaymentElement />

      {error ? (
        <div className="flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2.5 text-[13px] text-rose-700">
          <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          {error}
        </div>
      ) : null}

      <button
        type="submit"
        disabled={!stripe || submitting}
        className="inline-flex items-center justify-center gap-2 rounded-lg bg-nc-900 px-5 py-3 text-[14px] font-medium text-white transition hover:bg-nc-800 disabled:opacity-60"
      >
        {submitting ? (
          <Loader2 className="h-4 w-4 animate-spin" />
        ) : (
          <Lock className="h-4 w-4" />
        )}
        {submitting ? "Processing…" : "Pay and confirm"}
      </button>

      <p className="text-center text-[11.5px] leading-relaxed text-ink-400">
        The payment is processed by Nuitee Connect. Your card details never
        touch our servers.
      </p>
    </form>
  );
}

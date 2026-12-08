import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, CreditCard, Wallet, Building2 } from "lucide-react";
import HighlightedCode from "@/components/HighlightedCode";

export const metadata: Metadata = {
  title: "Payments & revenue",
  description:
    "Payment methods for Nuitee Connect bookings — user payment, account credit card, credit line, and commission reporting.",
};

const METHODS = [
  {
    icon: Wallet,
    title: "User payment",
    desc: "Accept payment from the guest with your own payment provider, then confirm the booking. You can use the Nuitee Connect payment SDK or integrate Stripe Elements directly for full control over the checkout UI.",
    href: "https://docs.nuitee.com/docs/user-payment",
  },
  {
    icon: CreditCard,
    title: "Account credit card",
    desc: "Pay directly from the credit card already on file for the account. The simplest setup for agencies that settle on a corporate card.",
    href: "https://docs.nuitee.com/docs/account-credit-card",
  },
  {
    icon: Building2,
    title: "Credit line",
    desc: "Used when you have contracted a credit line with Nuitee. Bookings are invoiced against the line instead of being charged at checkout.",
    href: "https://docs.nuitee.com/docs/credit-line",
  },
];

const STRIPE = `// Charge the guest with Stripe Elements, then confirm the booking
const paymentIntent = await stripe.paymentIntents.create({
  amount: Math.round(totalPrice * 100),
  currency: currency.toLowerCase(),
  metadata: { prebookId },
});

const booking = await liteApi.bookRate({
  prebookId,
  guestDetails: {
    title: 'Mr',
    firstName: 'Alex',
    lastName: 'Chen',
    email: 'alex@company.com',
    phone: '+393331234567',
  },
});`;

export default function PaymentsPage() {
  return (
    <div className="mx-auto max-w-[1000px] px-4 py-12 sm:px-6 sm:py-16">
      <header className="max-w-2xl">
        <span className="inline-flex items-center gap-2 rounded-full border border-nc-200 bg-nc-50 px-3 py-1 text-[11.5px] font-medium text-nc-700">
          Payments &amp; revenue
        </span>
        <h1 className="mt-4 text-[36px] leading-tight font-bold tracking-tight text-ink-950">
          Payments &amp; revenue
        </h1>
        <p className="mt-3 text-[16px] leading-relaxed text-ink-500">
          Choose how the booking gets paid. Nuitee Connect supports three
          payment methods — charge the guest yourself, bill the account card, or
          draw against a contracted credit line.
        </p>
      </header>

      <section className="mt-12 grid gap-4">
        {METHODS.map((m) => (
          <div key={m.title} className="nc-card flex gap-4 p-6">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-nc-500 to-nc-700 text-white">
              <m.icon className="h-5 w-5" />
            </span>
            <div>
              <h2 className="text-[16.5px] font-semibold text-ink-900">
                {m.title}
              </h2>
              <p className="mt-1.5 text-[14px] leading-relaxed text-ink-500">
                {m.desc}
              </p>
              <a
                href={m.href}
                target="_blank"
                rel="noreferrer"
                className="mt-2.5 inline-flex items-center gap-1.5 text-[13px] font-medium text-nc-700 hover:underline"
              >
                Official guide
                <ArrowRight className="h-3.5 w-3.5" />
              </a>
            </div>
          </div>
        ))}
      </section>

      <section className="mt-12">
        <h2 className="text-[22px] font-bold tracking-tight text-ink-900">
          Charging the guest yourself
        </h2>
        <p className="mt-2 max-w-2xl text-[15px] leading-relaxed text-ink-500">
          The most common setup for a booking site: take payment with your own
          provider, then confirm the reservation with the prebook ID you already
          hold.
        </p>
        <div className="mt-5">
          <HighlightedCode code={STRIPE} lang="javascript" label="checkout.js" />
        </div>
      </section>

      <section className="mt-12 rounded-2xl border border-nc-200 bg-nc-50/50 p-6">
        <h2 className="text-[17px] font-semibold text-nc-900">
          Tracking your revenue
        </h2>
        <p className="mt-2 text-[14px] leading-relaxed text-nc-900/80">
          The Analytics API reports bookings, revenue and commission earnings,
          plus source markets and property sales — so you can reconcile what you
          charged against what Nuitee Connect settled.
        </p>
        <div className="mt-4 flex flex-wrap gap-3">
          <Link
            href="/docs/analytics"
            className="inline-flex items-center gap-1.5 rounded-lg bg-nc-900 px-4 py-2 text-[13px] font-medium text-white transition hover:bg-nc-800"
          >
            Analytics API reference
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
          <Link
            href="/guides/recipes"
            className="inline-flex items-center gap-1.5 rounded-lg border border-nc-300 bg-white px-4 py-2 text-[13px] font-medium text-nc-800 transition hover:bg-nc-100"
          >
            Code recipes
          </Link>
        </div>
      </section>
    </div>
  );
}

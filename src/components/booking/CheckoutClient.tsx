"use client";

import { useEffect, useState } from "react";
import CheckoutForm from "@/components/checkout/CheckoutForm";
import { formatMoney } from "@/lib/booking/stay";

interface Props {
  offerId: string;
  hotelId: string;
  rateId: string;
}

interface HotelPick {
  offerId: string;
  hotelId: string;
  rateId: string;
  hotelName?: string;
  roomName?: string;
  board?: string;
  amount?: number;
  currency?: string;
  checkin?: string;
  checkout?: string;
}

interface PaySession {
  prebookId: string;
  transactionId: string;
  clientReference: string;
  secretKey: string;
  price?: number;
  currency?: string;
  holder: { firstName: string; lastName: string; email: string; phone: string };
}

const PICK_KEY = "alya-hotel";
const PAY_KEY = "alya-hotel-pay";

export default function CheckoutClient({ offerId, hotelId, rateId }: Props) {
  const [pick, setPick] = useState<HotelPick | null>(null);
  const [pay, setPay] = useState<PaySession | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    try {
      const raw = sessionStorage.getItem(PICK_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw) as HotelPick;
      if (parsed.offerId === offerId) setPick(parsed);
    } catch {
      setPick(null);
    }
  }, [offerId]);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!offerId) return;
    const form = new FormData(event.currentTarget);
    const text = (name: string) => String(form.get(name) ?? "").trim();
    const holder = {
      firstName: text("firstName"),
      lastName: text("lastName"),
      email: text("email"),
      phone: text("phone"),
    };
    if (holder.firstName.length < 2 || holder.lastName.length < 2) {
      setError("Prénom et nom : au moins 2 lettres. Nuitee refuse « Test ».");
      return;
    }
    setSubmitting(true);
    setError(null);
    const clientReference = `bk_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;

    try {
      const res = await fetch("/api/checkout/prebook", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          offerId,
          hotelId,
          rateId,
          price: pick?.amount,
          currency: pick?.currency,
          clientReference,
          usePaymentSdk: true,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.message ?? "Pré-réservation refusée");
      if (!json.secretKey || !json.prebookId || !json.transactionId) {
        throw new Error("Nuitee n’a pas renvoyé le paiement Stripe.");
      }
      const session: PaySession = {
        prebookId: json.prebookId,
        transactionId: json.transactionId,
        clientReference,
        secretKey: json.secretKey,
        price: json.price,
        currency: json.currency,
        holder,
      };
      sessionStorage.setItem(PAY_KEY, JSON.stringify(session));
      setPay(session);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Pré-réservation refusée");
    } finally {
      setSubmitting(false);
    }
  }

  if (!offerId) {
    return <p className="text-[15px] text-ink-700">Aucune chambre sélectionnée.</p>;
  }

  const total = formatMoney(pay?.price ?? pick?.amount, pay?.currency ?? pick?.currency);

  return (
    <div className="pb-28">
      <h1 className="text-[26px] font-bold text-ink-950">Client et paiement</h1>
      <p className="mt-2 text-[14px] text-ink-500">
        {pick?.hotelName || "Hôtel"}
        {pick?.roomName ? ` · ${pick.roomName}` : ""}
        {pick?.checkin && pick?.checkout ? ` · ${pick.checkin} → ${pick.checkout}` : ""}
      </p>
      <p className="mt-1 text-[14px] text-ink-500">
        Carte de test Stripe : 4242 4242 4242 4242, une date future, CVC 123.
      </p>

      {!pay ? (
        <>
          <form id="hotel-pay" onSubmit={submit} className="mt-6 grid gap-3 sm:grid-cols-2">
            <Field name="firstName" label="Prénom" />
            <Field name="lastName" label="Nom" />
            <Field name="email" label="E-mail" type="email" className="sm:col-span-2" />
            <Field name="phone" label="Téléphone" placeholder="+213555123456" className="sm:col-span-2" />
            {error ? (
              <p className="sm:col-span-2 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-[13px] text-rose-700">
                {error}
              </p>
            ) : null}
          </form>
          <div className="fixed inset-x-0 bottom-0 z-40 border-t border-ink-200 bg-white px-4 py-3">
            <div className="mx-auto flex max-w-[900px] items-center justify-between gap-3">
              <p className="text-[16px] font-bold text-ink-950">{total}</p>
              <button
                type="submit"
                form="hotel-pay"
                disabled={submitting}
                className="rounded-lg bg-nc-900 px-6 py-3 text-[15px] font-semibold text-white disabled:opacity-60"
              >
                {submitting ? "Vérification…" : "Payer"}
              </button>
            </div>
          </div>
        </>
      ) : (
        <div className="mt-6 rounded-xl border border-ink-200 bg-white p-5">
          <p className="text-[14px] font-semibold text-ink-900">{total} à payer</p>
          <p className="mt-1 mb-4 text-[12.5px] text-ink-500">
            4242 4242 4242 4242 · date future · CVC 123
          </p>
          <CheckoutForm
            clientSecret={pay.secretKey}
            returnUrl={`${window.location.origin}/booking/confirmation?prebookId=${encodeURIComponent(pay.prebookId)}&clientReference=${encodeURIComponent(pay.clientReference)}`}
          />
        </div>
      )}
    </div>
  );
}

function Field({
  name,
  label,
  type = "text",
  placeholder,
  className,
}: {
  name: string;
  label: string;
  type?: string;
  placeholder?: string;
  className?: string;
}) {
  return (
    <label className={`text-[13px] text-ink-600 ${className ?? ""}`}>
      {label}
      <input
        name={name}
        type={type}
        required
        placeholder={placeholder}
        autoComplete={name === "phone" ? "tel" : name}
        className="mt-1 w-full rounded-lg border border-ink-200 bg-white px-3 py-2.5 text-[14px] text-ink-900 outline-none"
      />
    </label>
  );
}

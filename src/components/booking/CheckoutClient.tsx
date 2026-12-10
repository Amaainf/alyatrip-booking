"use client";

import { useState, useSyncExternalStore } from "react";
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
  occupancyLabel?: string;
}

interface PaySession {
  prebookId: string;
  transactionId: string;
  clientReference: string;
  secretKey: string;
  checkoutToken: string;
  price?: number | string;
  currency?: string;
  holder: { firstName: string; lastName: string; email: string; phone: string };
}

const PICK_KEY = "alya-hotel";
const PAY_KEY = "alya-hotel-pay";

let hotelPickRaw = "";
let hotelPickId = "";
let hotelPickValue: HotelPick | null = null;

function hotelPickSnapshot(offerId: string) {
  const raw = sessionStorage.getItem(PICK_KEY) ?? "";
  if (hotelPickRaw === raw && hotelPickId === offerId) return hotelPickValue;
  hotelPickRaw = raw;
  hotelPickId = offerId;
  try {
    if (!raw) {
      hotelPickValue = null;
      return hotelPickValue;
    }
    const parsed = JSON.parse(raw) as HotelPick;
    hotelPickValue = parsed.offerId === offerId ? parsed : null;
  } catch {
    hotelPickValue = null;
  }
  return hotelPickValue;
}

function subscribeStore() {
  return () => {};
}

export default function CheckoutClient({ offerId, hotelId, rateId }: Props) {
  const pick = useSyncExternalStore(subscribeStore, () => hotelPickSnapshot(offerId), () => null);
  const [pay, setPay] = useState<PaySession | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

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
    const clientReference = crypto.randomUUID();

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
      if (json.simulated || json.status === "SIMULATED") {
        throw new Error(json.message ?? "Simulation. Nuitée n'a pas confirmé ce séjour.");
      }
      if (!json.secretKey || !json.prebookId || !json.transactionId || !json.checkoutToken) {
        throw new Error("Nuitee n'a pas renvoyé le paiement.");
      }
      const session: PaySession = {
        prebookId: json.prebookId,
        transactionId: json.transactionId,
        clientReference: json.clientReference ?? clientReference,
        secretKey: json.secretKey,
        checkoutToken: json.checkoutToken,
        price: json.price,
        currency: json.currency,
        holder,
      };
      sessionStorage.setItem(
        PAY_KEY,
        JSON.stringify({
          prebookId: session.prebookId,
          clientReference: session.clientReference,
          checkoutToken: session.checkoutToken,
          price: session.price,
          currency: session.currency,
          holder: session.holder,
        }),
      );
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
    <div>
      <h1 className="text-[26px] font-bold text-ink-950">Client et paiement</h1>
      <p className="mt-2 text-[14px] text-ink-600">
        {pick?.hotelName || "Hôtel"}
        {pick?.roomName ? ` · ${pick.roomName}` : ""}
        {pick?.checkin && pick?.checkout ? ` · ${pick.checkin} → ${pick.checkout}` : ""}
      </p>
      {pick?.occupancyLabel ? (
        <p className="mt-1 text-[14px] text-ink-700">{pick.occupancyLabel}</p>
      ) : null}
      <p className="mt-1 text-[13px] text-ink-500">
        Ce total est celui renvoyé pour cette occupation. Il n’est pas recalculé ici.
      </p>
      <p className="mt-2 text-[14px] text-ink-500">
        Carte de test Stripe : 4242 4242 4242 4242, une date future, CVC 123.
      </p>

      {!pay ? (
        <form onSubmit={submit} className="mt-6 rounded-xl border border-ink-200 bg-white p-4 sm:p-5">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field name="firstName" label="Prénom" />
            <Field name="lastName" label="Nom" />
            <Field name="email" label="E-mail" type="email" className="sm:col-span-2" />
            <Field name="phone" label="Téléphone" placeholder="+213555123456" className="sm:col-span-2" />
          </div>
          {error ? (
            <p className="mt-4 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-[13px] text-rose-700">
              {error}
            </p>
          ) : null}
          <div className="mt-5 flex flex-col gap-3 border-t border-ink-100 pt-4 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-[18px] font-bold text-ink-950">{total}</p>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-lg bg-nc-900 px-6 py-3 text-[15px] font-semibold text-white disabled:opacity-60"
            >
              {submitting ? "Vérification…" : "Payer"}
            </button>
          </div>
        </form>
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
        className="bk-control mt-1"
      />
    </label>
  );
}

"use client";

import { useState, useSyncExternalStore } from "react";
import {
  BedDouble,
  CalendarDays,
  CreditCard,
  Lock,
  ShieldCheck,
  Users,
} from "lucide-react";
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
      setError("Prénom et nom : au moins 2 lettres. AlyaTrip refuse « Test ».");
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
        throw new Error(json.message ?? "Simulation. AlyaTrip n'a pas confirmé ce séjour.");
      }
      if (!json.secretKey || !json.prebookId || !json.transactionId || !json.checkoutToken) {
        throw new Error("AlyaTrip n'a pas renvoyé le paiement.");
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
    <div className="checkout-pro">
      <div className="checkout-pro-head">
        <p className="bk-eyebrow">Paiement sécurisé</p>
        <h1>Client et paiement</h1>
        <p className="checkout-pro-secure">
          <Lock size={14} /> Paiement chiffré via Alya Dev Trip Connector / Stripe
        </p>
      </div>

      <div className="checkout-pro-grid">
        <aside className="checkout-summary-card">
          <p className="checkout-summary-label">Votre séjour</p>
          <h2>{pick?.hotelName || "Hôtel"}</h2>
          {pick?.roomName ? (
            <p className="checkout-summary-room">
              <BedDouble size={14} /> {pick.roomName}
            </p>
          ) : null}
          {pick?.checkin && pick?.checkout ? (
            <p className="checkout-summary-meta">
              <CalendarDays size={14} /> {pick.checkin} → {pick.checkout}
            </p>
          ) : null}
          {pick?.occupancyLabel ? (
            <p className="checkout-summary-meta">
              <Users size={14} /> {pick.occupancyLabel}
            </p>
          ) : null}
          <div className="checkout-summary-total">
            <span>Total</span>
            <strong>{total}</strong>
          </div>
          <p className="checkout-summary-note">
            Total renvoyé pour cette occupation — non recalculé ici.
          </p>
          <div className="checkout-pay-brands" aria-label="Cartes acceptées">
            <span className="is-visa">VISA</span>
            <span className="is-mc">Mastercard</span>
            <span className="is-amex">AMEX</span>
            <span className="is-stripe">Stripe</span>
          </div>
        </aside>

        <div className="checkout-main-card">
          {!pay ? (
            <form onSubmit={submit}>
              <div className="checkout-step-title">
                <ShieldCheck size={16} />
                <h2>Coordonnées du client</h2>
              </div>
              <div className="mt-4 grid gap-4 sm:grid-cols-2">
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
              <div className="checkout-actions">
                <div>
                  <p className="checkout-actions-total">{total}</p>
                  <p className="text-[12px] text-ink-500">Étape suivante : carte bancaire</p>
                </div>
                <button type="submit" disabled={submitting} className="checkout-pay-btn">
                  <CreditCard size={16} />
                  {submitting ? "Vérification…" : "Continuer vers le paiement"}
                </button>
              </div>
            </form>
          ) : (
            <div>
              <div className="checkout-step-title">
                <Lock size={16} />
                <h2>Carte bancaire</h2>
              </div>
              <p className="mt-2 text-[13px] text-ink-500">
                {total} à payer · sandbox : 4242 4242 4242 4242 · date future · CVC 123
              </p>
              <div className="mt-5">
                <CheckoutForm
                  clientSecret={pay.secretKey}
                  returnUrl={`${window.location.origin}/booking/confirmation?prebookId=${encodeURIComponent(pay.prebookId)}&clientReference=${encodeURIComponent(pay.clientReference)}`}
                />
              </div>
            </div>
          )}
        </div>
      </div>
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
    <label className={`checkout-field ${className ?? ""}`}>
      <span>{label}</span>
      <input
        name={name}
        type={type}
        required
        placeholder={placeholder}
        autoComplete={name === "phone" ? "tel" : name}
      />
    </label>
  );
}

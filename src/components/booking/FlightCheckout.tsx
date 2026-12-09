"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import CheckoutForm from "@/components/checkout/CheckoutForm";
import { formatMoney } from "@/lib/booking/stay";
import { loadFlightPick } from "@/lib/booking/flight-view";

const PAY_KEY = "alya-flight-pay";

interface PaySession {
  prebookId: string;
  transactionId: string;
  clientReference: string;
  secretKey: string;
  price?: number;
  currency?: string;
}

export default function FlightCheckout() {
  const router = useRouter();
  const [offerId, setOfferId] = useState<string | null>(null);
  const [ready, setReady] = useState(false);
  const [pay, setPay] = useState<PaySession | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const pick = loadFlightPick();
    const offers = pick?.journey.offers?.length
      ? pick.journey.offers
      : pick?.journey.cheapestOffer
        ? [pick.journey.cheapestOffer]
        : [];
    const id =
      offers.find((o) => o.offerId === pick?.offerId)?.offerId ?? offers[0]?.offerId ?? null;
    setOfferId(id ?? null);
    setReady(true);
  }, []);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!offerId) return;
    const form = new FormData(event.currentTarget);
    const text = (name: string) => String(form.get(name) ?? "").trim();
    setSubmitting(true);
    setError(null);

    const clientReference = `fl_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;
    const passenger = {
      passengerType: 0,
      firstName: text("firstName"),
      lastName: text("lastName"),
      birthday: text("birthday"),
      gender: text("gender"),
      nationality: text("nationality").toUpperCase(),
      documentType: text("documentType"),
      documentNumber: text("documentNumber"),
      documentIssueCountry: text("documentIssueCountry").toUpperCase(),
      documentExpiry: text("documentExpiry"),
    };

    try {
      const res = await fetch("/api/flights/checkout/prebook", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          offerId,
          clientReference,
          contact: {
            firstName: passenger.firstName,
            lastName: passenger.lastName,
            email: text("email"),
            phoneCountryCode: text("phoneCountryCode").replace(/^\+/, ""),
            phoneNumber: text("phoneNumber"),
          },
          passengers: [passenger],
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.message ?? "Pré-réservation refusée");

      const session: PaySession = {
        prebookId: json.prebookId,
        transactionId: json.transactionId,
        clientReference: json.clientReference,
        secretKey: json.secretKey,
        price: json.price,
        currency: json.currency,
      };
      sessionStorage.setItem(PAY_KEY, JSON.stringify(session));
      setPay(session);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Pré-réservation refusée");
    } finally {
      setSubmitting(false);
    }
  }

  if (!ready) return null;

  if (!offerId) {
    return (
      <div className="mx-auto max-w-[720px] px-4 py-12">
        <p className="text-[15px] text-ink-700">Aucun tarif sélectionné.</p>
        <button type="button" onClick={() => router.back()} className="mt-3 text-[14px] font-medium">
          Retour au vol
        </button>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-[720px] px-4 py-10 pb-28">
      <h1 className="text-[26px] font-bold text-ink-950">Passager et paiement</h1>
      <p className="mt-2 text-[14px] text-ink-500">
        Carte de test Stripe : 4242 4242 4242 4242, une date future, CVC 123.
      </p>

      {!pay ? (
        <>
        <form id="flight-pay" onSubmit={submit} className="mt-6 grid gap-3 sm:grid-cols-2">
          <Field name="firstName" label="Prénom" />
          <Field name="lastName" label="Nom" />
          <Field name="email" label="E-mail" type="email" className="sm:col-span-2" />
          <Field name="phoneCountryCode" label="Indicatif" placeholder="213" />
          <Field name="phoneNumber" label="Téléphone" />
          <Field name="birthday" label="Date de naissance" type="date" />
          <label className="text-[13px] text-ink-600">
            Sexe
            <select name="gender" required className="bk-field-input mt-1 w-full">
              <option value="M">Homme</option>
              <option value="F">Femme</option>
            </select>
          </label>
          <Field name="nationality" label="Nationalité" placeholder="DZ" maxLength={2} />
          <label className="text-[13px] text-ink-600">
            Document de voyage
            <select name="documentType" required className="bk-field-input mt-1 w-full">
              <option value="passport">Passeport</option>
              <option value="id">Carte d’identité</option>
            </select>
          </label>
          <Field name="documentNumber" label="Numéro du document" />
          <Field name="documentIssueCountry" label="Pays d’émission" placeholder="DZ" maxLength={2} />
          <Field name="documentExpiry" label="Expiration" type="date" />

          {error ? (
            <p className="sm:col-span-2 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-[13px] text-rose-700">
              {error}
            </p>
          ) : null}

          <button
            type="submit"
            disabled={submitting}
            className="sm:col-span-2 rounded-lg bg-nc-900 px-5 py-3 text-[14px] font-medium text-white disabled:opacity-60"
          >
            {submitting ? "Vérification du tarif…" : "Payer"}
          </button>
        </form>
        <div className="fixed inset-x-0 bottom-0 z-40 border-t border-ink-200 bg-white px-4 py-3">
          <div className="mx-auto flex max-w-[720px] justify-end">
            <button
              type="submit"
              form="flight-pay"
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
          <p className="text-[14px] font-semibold text-ink-900">
            {formatMoney(pay.price, pay.currency)} à payer
          </p>
          <p className="mt-1 mb-4 text-[12.5px] text-ink-500">
            4242 4242 4242 4242 · date future · CVC 123
          </p>
          <CheckoutForm
            clientSecret={pay.secretKey}
            returnUrl={`${window.location.origin}/booking/flights/confirmation?prebookId=${encodeURIComponent(pay.prebookId)}&clientReference=${encodeURIComponent(pay.clientReference)}`}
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
  maxLength,
  className,
}: {
  name: string;
  label: string;
  type?: string;
  placeholder?: string;
  maxLength?: number;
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
        maxLength={maxLength}
        className="bk-field-input mt-1 w-full"
      />
    </label>
  );
}

"use client";

import { useState, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import { CreditCard, Lock, Plane, ShieldCheck, Users } from "lucide-react";
import CheckoutForm from "@/components/checkout/CheckoutForm";
import { formatMoney } from "@/lib/booking/stay";
import {
  flightGateServerSnapshot,
  flightGateSnapshot,
  selectedFlightOfferId,
  subscribeBrowserStore,
} from "@/lib/booking/flight-view";
import {
  birthdayMatchesBand,
  flightPartyLabel,
  defaultFlightParty,
  flightPassengerSlots,
  loadFlightParty,
} from "@/lib/booking/party";

const PAY_KEY = "alya-flight-pay";

interface PaySession {
  prebookId: string;
  transactionId: string;
  clientReference: string;
  secretKey: string;
  checkoutToken: string;
  price?: number | string;
  currency?: string;
}

export default function FlightCheckout() {
  const router = useRouter();
  const gate = useSyncExternalStore(subscribeBrowserStore, flightGateSnapshot, flightGateServerSnapshot);
  const party = useSyncExternalStore(subscribeBrowserStore, loadFlightParty, defaultFlightParty);
  const offerId = gate.ready
    ? selectedFlightOfferId(gate.journey ? { journey: gate.journey, offerId: gate.offerId } : null)
    : null;
  const [pay, setPay] = useState<PaySession | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!offerId) return;
    const form = new FormData(event.currentTarget);
    const text = (name: string) => String(form.get(name) ?? "").trim();
    const party = loadFlightParty();
    const slots = flightPassengerSlots(party);
    const onDate = party.departure || new Date().toISOString().slice(0, 10);
    const passengers = slots.map((slot, index) => {
      const birthday = text(`p${index}_birthday`);
      return {
        slot,
        passenger: {
          passengerType: slot.passengerType,
          firstName: text(`p${index}_firstName`),
          lastName: text(`p${index}_lastName`),
          birthday,
          gender: text(`p${index}_gender`),
          nationality: text(`p${index}_nationality`).toUpperCase(),
          documentType: text(`p${index}_documentType`),
          documentNumber: text(`p${index}_documentNumber`),
          documentIssueCountry: text(`p${index}_documentIssueCountry`).toUpperCase(),
          documentExpiry: text(`p${index}_documentExpiry`),
        },
        birthdayError: birthdayMatchesBand(birthday, onDate, slot.band),
      };
    });
    const birthdayError = passengers.find((item) => item.birthdayError)?.birthdayError;
    if (birthdayError) {
      setError(birthdayError);
      return;
    }
    setSubmitting(true);
    setError(null);
    const clientReference = crypto.randomUUID();
    const lead = passengers[0]?.passenger;

    try {
      const res = await fetch("/api/flights/checkout/prebook", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          offerId,
          clientReference,
          contact: {
            firstName: lead?.firstName ?? "",
            lastName: lead?.lastName ?? "",
            email: text("email"),
            phoneCountryCode: text("phoneCountryCode").replace(/^\+/, ""),
            phoneNumber: text("phoneNumber"),
          },
          passengers: passengers.map((item) => item.passenger),
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.message ?? "Pré-réservation refusée");

      if (json.simulated || json.status === "SIMULATED") {
        throw new Error(json.message ?? "Simulation. AlyaTrip n'a pas confirmé ce billet.");
      }
      if (!json.secretKey || !json.prebookId || !json.transactionId || !json.checkoutToken) {
        throw new Error("AlyaTrip n'a pas renvoyé le paiement.");
      }
      const session: PaySession = {
        prebookId: json.prebookId,
        transactionId: json.transactionId,
        clientReference: json.clientReference,
        secretKey: json.secretKey,
        checkoutToken: json.checkoutToken,
        price: json.price,
        currency: json.currency,
      };
      sessionStorage.setItem(
        PAY_KEY,
        JSON.stringify({
          prebookId: session.prebookId,
          clientReference: session.clientReference,
          checkoutToken: session.checkoutToken,
          price: session.price,
          currency: session.currency,
        }),
      );
      setPay(session);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Pré-réservation refusée");
    } finally {
      setSubmitting(false);
    }
  }

  if (!gate.ready) return null;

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

  const slots = flightPassengerSlots(party);
  const total = formatMoney(pay?.price, pay?.currency);

  return (
    <div className="mx-auto max-w-[980px] px-4 py-10 sm:px-6 sm:py-14">
      <div className="checkout-pro">
        <div className="checkout-pro-head">
          <p className="bk-eyebrow">Paiement sécurisé</p>
          <h1>Passagers et paiement</h1>
          <p className="checkout-pro-secure">
            <Lock size={14} /> Paiement chiffré via Alya Dev Trip Connector / Stripe
          </p>
        </div>

        <div className="checkout-pro-grid">
          <aside className="checkout-summary-card">
            <p className="checkout-summary-label">Votre vol</p>
            <h2>Billet AlyaTrip</h2>
            <p className="checkout-summary-meta">
              <Plane size={14} /> Offre sélectionnée
            </p>
            <p className="checkout-summary-meta">
              <Users size={14} /> {flightPartyLabel(party)}
            </p>
            <div className="checkout-summary-total">
              <span>Total</span>
              <strong>{pay ? total : "—"}</strong>
            </div>
            <p className="checkout-summary-note">
              Total affiché après vérification AlyaTrip — non estimé ici.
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
              <form onSubmit={submit} className="flex flex-col gap-4">
                <div className="checkout-step-title">
                  <ShieldCheck size={16} />
                  <h2>Contact & passagers</h2>
                </div>
                <p className="text-[13px] text-ink-500">
                  Chaque personne du décompte a sa fiche. Le total s’affiche après vérification.
                </p>

                <section className="rounded-xl border border-[#ebe8e1] bg-[#faf9f6] p-4">
                  <h3 className="text-[14px] font-semibold text-ink-950">Contact</h3>
                  <div className="mt-3 grid gap-4 sm:grid-cols-2">
                    <Field name="email" label="E-mail" type="email" className="sm:col-span-2" />
                    <Field name="phoneCountryCode" label="Indicatif" placeholder="213" />
                    <Field name="phoneNumber" label="Téléphone" />
                  </div>
                </section>

                {slots.map((slot, index) => (
                  <section
                    key={`${slot.band}-${index}`}
                    className="rounded-xl border border-[#ebe8e1] bg-[#faf9f6] p-4"
                  >
                    <h3 className="text-[14px] font-semibold text-ink-950">{slot.label}</h3>
                    <div className="mt-3 grid gap-4 sm:grid-cols-2">
                      <Field name={`p${index}_firstName`} label="Prénom" />
                      <Field name={`p${index}_lastName`} label="Nom" />
                      <Field name={`p${index}_birthday`} label="Date de naissance" type="date" />
                      <label className="checkout-field">
                        <span>Sexe</span>
                        <select name={`p${index}_gender`} required>
                          <option value="M">Homme</option>
                          <option value="F">Femme</option>
                        </select>
                      </label>
                      <Field name={`p${index}_nationality`} label="Nationalité" placeholder="DZ" maxLength={2} />
                      <label className="checkout-field">
                        <span>Document de voyage</span>
                        <select name={`p${index}_documentType`} required>
                          <option value="passport">Passeport</option>
                          <option value="id">Carte d’identité</option>
                        </select>
                      </label>
                      <Field name={`p${index}_documentNumber`} label="Numéro du document" />
                      <Field
                        name={`p${index}_documentIssueCountry`}
                        label="Pays d’émission"
                        placeholder="DZ"
                        maxLength={2}
                      />
                      <Field
                        name={`p${index}_documentExpiry`}
                        label="Expiration"
                        type="date"
                        className="sm:col-span-2"
                      />
                    </div>
                  </section>
                ))}

                {error ? (
                  <p className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-[13px] text-rose-700">
                    {error}
                  </p>
                ) : null}

                <div className="checkout-actions">
                  <div>
                    <p className="text-[12px] text-ink-500">Étape suivante : carte bancaire</p>
                  </div>
                  <button type="submit" disabled={submitting} className="checkout-pay-btn">
                    <CreditCard size={16} />
                    {submitting ? "Vérification du tarif…" : "Continuer vers le paiement"}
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
                    returnUrl={`${window.location.origin}/booking/flights/confirmation?prebookId=${encodeURIComponent(pay.prebookId)}&clientReference=${encodeURIComponent(pay.clientReference)}`}
                  />
                </div>
              </div>
            )}
          </div>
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
    <label className={`checkout-field ${className ?? ""}`}>
      <span>{label}</span>
      <input
        name={name}
        type={type}
        required
        placeholder={placeholder}
        maxLength={maxLength}
        autoComplete={name.includes("firstName") ? "given-name" : name.includes("lastName") ? "family-name" : undefined}
      />
    </label>
  );
}

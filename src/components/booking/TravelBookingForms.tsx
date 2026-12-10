"use client";

import { useMemo, useState } from "react";
import { Building2, FileText, Landmark, Loader2 } from "lucide-react";
import {
  CHILD_AGE_LABEL,
  INFANT_AGE_LABEL,
  formatDzd,
  joinPersonName,
  travelAmount,
} from "@/lib/travel/pricing";

type Departure = {
  id: string;
  departAt: string;
  returnAt: string | null;
  seatsLeft: number;
  open: boolean;
  label: string | null;
};

export function TravelBookingForms({
  offerId,
  priceAdult,
  priceChild,
  priceInfant,
  departures,
}: {
  offerId: string;
  priceAdult: number;
  priceChild: number;
  priceInfant: number;
  departures: Departure[];
}) {
  const openDeps = departures.filter((d) => d.open);
  const [departureId, setDepartureId] = useState(openDeps[0]?.id ?? "");
  const [adults, setAdults] = useState(2);
  const [children, setChildren] = useState(0);
  const [infants, setInfants] = useState(0);
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [payMode, setPayMode] = useState<"TRANSFER" | "AGENCY">("AGENCY");
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);

  const total = useMemo(() => {
    try {
      return travelAmount({
        adults,
        children,
        infants,
        priceAdult,
        priceChild,
        priceInfant,
      });
    } catch {
      return 0;
    }
  }, [adults, children, infants, priceAdult, priceChild, priceInfant]);

  async function submit(kind: "inquiry" | "reservation") {
    setBusy(true);
    setStatus("");
    const fullName = joinPersonName(firstName, lastName);
    const payload = {
      offerId,
      departureId: departureId || null,
      fullName,
      phone,
      email,
      message,
      adults,
      children,
      infants,
      payMode,
    };
    const url = kind === "inquiry" ? "/api/travel/inquiries" : "/api/travel/reservations";
    const body = kind === "inquiry" ? payload : { ...payload, departureId };
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const json = await res.json();
    if (!res.ok || !json.ok) {
      setStatus(json.error?.message || "Échec.");
      setBusy(false);
      return;
    }
    setStatus(
      kind === "inquiry"
        ? "Devis envoyé. L'agence vous contacte."
        : `Réservation enregistrée · réf ${json.reference} · ${formatDzd(json.amount)}. Paiement virement ou agence.`,
    );
    setBusy(false);
  }

  const ready = Boolean(firstName.trim() && lastName.trim() && phone.trim());

  return (
    <div className="travel-book-card">
      <h2>Devis ou réservation</h2>
      <p className="mt-1 text-[13px] text-ink-500">
        Enfant {CHILD_AGE_LABEL} · Bébé {INFANT_AGE_LABEL}
      </p>
      <p className="mt-3 text-[22px] font-bold text-ink-950">{formatDzd(total)}</p>
      <p className="text-[12px] text-ink-500">Estimation selon le nombre de voyageurs</p>

      {openDeps.length === 0 ? (
        <p className="mt-4 text-[14px] text-rose-700">Aucun départ disponible (complet ou passé).</p>
      ) : (
        <div className="mt-5 grid gap-3">
          <label className="travel-field">
            <span>Départ</span>
            <select value={departureId} onChange={(e) => setDepartureId(e.target.value)}>
              {openDeps.map((d) => (
                <option key={d.id} value={d.id}>
                  {(d.label || d.departAt.slice(0, 10)) + ` · ${d.seatsLeft} places`}
                </option>
              ))}
            </select>
          </label>

          <div className="grid grid-cols-3 gap-2">
            <label className="travel-field">
              <span>Adultes</span>
              <input type="number" min={0} value={adults} onChange={(e) => setAdults(Number(e.target.value))} />
            </label>
            <label className="travel-field">
              <span>Enfants</span>
              <input type="number" min={0} value={children} onChange={(e) => setChildren(Number(e.target.value))} />
            </label>
            <label className="travel-field">
              <span>Bébés</span>
              <input type="number" min={0} value={infants} onChange={(e) => setInfants(Number(e.target.value))} />
            </label>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <label className="travel-field">
              <span>Prénom</span>
              <input value={firstName} onChange={(e) => setFirstName(e.target.value)} />
            </label>
            <label className="travel-field">
              <span>Nom</span>
              <input value={lastName} onChange={(e) => setLastName(e.target.value)} />
            </label>
          </div>
          <label className="travel-field">
            <span>Téléphone</span>
            <input value={phone} onChange={(e) => setPhone(e.target.value)} />
          </label>
          <label className="travel-field">
            <span>Email (optionnel)</span>
            <input value={email} onChange={(e) => setEmail(e.target.value)} />
          </label>
          <label className="travel-field">
            <span>Message</span>
            <textarea value={message} onChange={(e) => setMessage(e.target.value)} rows={3} />
          </label>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              className={`travel-pay-choice ${payMode === "AGENCY" ? "is-active" : ""}`}
              onClick={() => setPayMode("AGENCY")}
            >
              <Building2 size={15} /> Agence
            </button>
            <button
              type="button"
              className={`travel-pay-choice ${payMode === "TRANSFER" ? "is-active" : ""}`}
              onClick={() => setPayMode("TRANSFER")}
            >
              <Landmark size={15} /> Virement
            </button>
          </div>

          <div className="flex flex-col gap-2">
            <button
              type="button"
              disabled={busy || !ready}
              onClick={() => void submit("inquiry")}
              className="travel-btn-secondary"
            >
              {busy ? <Loader2 size={15} className="animate-spin" /> : <FileText size={15} />}
              Demander un devis
            </button>
            <button
              type="button"
              disabled={busy || !ready || !departureId}
              onClick={() => void submit("reservation")}
              className="travel-btn-primary"
            >
              Réserver maintenant
            </button>
          </div>
        </div>
      )}
      {status ? <p className="mt-3 rounded-lg bg-emerald-50 px-3 py-2 text-[13px] text-emerald-900">{status}</p> : null}
    </div>
  );
}

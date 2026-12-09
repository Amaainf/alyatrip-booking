"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";

const PAY_KEY = "alya-flight-pay";

export default function FlightConfirmation() {
  const params = useSearchParams();
  const [message, setMessage] = useState("Confirmation du billet…");
  const [bookingId, setBookingId] = useState<string | null>(null);
  const [pnr, setPnr] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const redirect = params.get("redirect_status");
    if (redirect && redirect !== "succeeded") {
      setFailed(true);
      setMessage("Le paiement Stripe n’a pas abouti.");
      return;
    }

    let pay: { prebookId?: string; transactionId?: string; clientReference?: string } | null = null;
    try {
      const stored = sessionStorage.getItem(PAY_KEY);
      pay = stored
        ? (JSON.parse(stored) as { prebookId?: string; transactionId?: string; clientReference?: string })
        : null;
    } catch {
      pay = null;
    }
    const prebookId = params.get("prebookId") || pay?.prebookId;
    const clientReference = params.get("clientReference") || pay?.clientReference;
    const transactionId = pay?.transactionId;

    if (!prebookId || !clientReference || !transactionId) {
      setFailed(true);
      setMessage("Paiement introuvable. Reprenez le vol.");
      return;
    }

    let cancelled = false;
    fetch("/api/flights/checkout/book", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ prebookId, clientReference, transactionId }),
    })
      .then(async (res) => {
        const json = await res.json();
        if (cancelled) return;
        if (!res.ok) throw new Error(json.message ?? "Réservation refusée");
        setBookingId(json.bookingId);
        setPnr(json.pnr);
        setMessage("Billet confirmé.");
      })
      .catch((e) => {
        if (cancelled) return;
        setFailed(true);
        setMessage(e instanceof Error ? e.message : "Réservation refusée");
      });

    return () => {
      cancelled = true;
    };
  }, [params]);

  return (
    <div className="mx-auto max-w-[640px] px-4 py-16 text-center">
      <h1 className="text-[26px] font-bold text-ink-950">{failed ? "Paiement incomplet" : "Vol"}</h1>
      <p className="mt-3 text-[15px] text-ink-600">{message}</p>
      {bookingId ? (
        <p className="mt-4 font-mono text-[13px] text-ink-800">Réservation {bookingId}</p>
      ) : null}
      {pnr ? <p className="mt-1 font-mono text-[13px] text-ink-800">PNR {pnr}</p> : null}
      <Link href="/booking/flights/search" className="mt-8 inline-block text-[14px] font-medium text-ink-900">
        Retour aux vols
      </Link>
    </div>
  );
}

"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";

const PAY_KEY = "alya-flight-pay";

interface StoredPay {
  prebookId?: string;
  clientReference?: string;
  checkoutToken?: string;
  secretKey?: string;
}

export default function FlightConfirmation() {
  const params = useSearchParams();
  const redirectStatus = params.get("redirect_status");
  const redirectFailed = Boolean(redirectStatus && redirectStatus !== "succeeded");
  const [message, setMessage] = useState("Confirmation du billet…");
  const [bookingId, setBookingId] = useState<string | null>(null);
  const [pnr, setPnr] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (redirectFailed) return;

    let pay: StoredPay | null = null;
    try {
      const stored = sessionStorage.getItem(PAY_KEY);
      pay = stored ? (JSON.parse(stored) as StoredPay) : null;
      if (pay && "secretKey" in pay) {
        delete pay.secretKey;
        sessionStorage.setItem(PAY_KEY, JSON.stringify(pay));
      }
    } catch {
      pay = null;
    }
    const prebookId = params.get("prebookId") || pay?.prebookId;
    const clientReference = params.get("clientReference") || pay?.clientReference;
    const checkoutToken = pay?.checkoutToken;

    if (!prebookId || !clientReference || !checkoutToken) {
      const timer = window.setTimeout(() => {
        setFailed(true);
        setMessage("Paiement introuvable. Reprenez le vol.");
      }, 0);
      return () => window.clearTimeout(timer);
    }

    let cancelled = false;
    fetch("/api/flights/checkout/book", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ prebookId, clientReference, checkoutToken }),
    })
      .then(async (res) => {
        const json = await res.json();
        if (cancelled) return;
        if (!res.ok) {
          if (res.status !== 503) sessionStorage.removeItem(PAY_KEY);
          throw new Error(json.message ?? "Réservation refusée");
        }
        sessionStorage.removeItem(PAY_KEY);
        if (json.simulated || json.status === "SIMULATED" || json.confirmed !== true) {
          setBookingId(null);
          setPnr(null);
          setMessage(
            json.message ??
              (json.amountMismatch
                ? "Le montant renvoyé ne correspond pas à la session. Le billet n'est pas marqué confirmé."
                : "AlyaTrip n'a pas confirmé ce billet."),
          );
          return;
        }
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
  }, [params, redirectFailed]);

  const shownFailed = redirectFailed || failed;
  const shownMessage = redirectFailed ? "Le paiement Stripe n’a pas abouti." : message;

  return (
    <div className="mx-auto max-w-[640px] px-4 py-16 text-center">
      <h1 className="text-[26px] font-bold text-ink-950">{shownFailed ? "Paiement incomplet" : "Vol"}</h1>
      <p className="mt-3 text-[15px] text-ink-600">{shownMessage}</p>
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

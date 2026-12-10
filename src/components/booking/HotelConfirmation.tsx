"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";

const PAY_KEY = "alya-hotel-pay";

interface PaySession {
  prebookId?: string;
  clientReference?: string;
  checkoutToken?: string;
  holder?: { firstName: string; lastName: string; email: string; phone: string };
}

export default function HotelConfirmation() {
  const params = useSearchParams();
  const redirectStatus = params.get("redirect_status");
  const redirectFailed = Boolean(redirectStatus && redirectStatus !== "succeeded");
  const [message, setMessage] = useState("Confirmation de la réservation…");
  const [bookingId, setBookingId] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (redirectFailed) return;

    let pay: PaySession | null = null;
    try {
      const stored = sessionStorage.getItem(PAY_KEY);
      pay = stored ? (JSON.parse(stored) as PaySession) : null;
    } catch {
      pay = null;
    }

    if (pay && "secretKey" in pay) {
      const stored = { ...pay };
      delete (stored as { secretKey?: string }).secretKey;
      sessionStorage.setItem(PAY_KEY, JSON.stringify(stored));
    }

    const prebookId = params.get("prebookId") || pay?.prebookId;
    const clientReference = params.get("clientReference") || pay?.clientReference;
    const holder = pay?.holder;
    const checkoutToken = pay?.checkoutToken;
    if (!prebookId || !clientReference || !checkoutToken || !holder) {
      const timer = window.setTimeout(() => {
        setFailed(true);
        setMessage("Paiement introuvable. Reprenez la chambre.");
      }, 0);
      return () => window.clearTimeout(timer);
    }

    let cancelled = false;
    fetch("/api/checkout/book", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        prebookId,
        clientReference,
        checkoutToken,
        holder,
        guests: [{ occupancyNumber: 1, ...holder }],
        metadata: {
          language: navigator.language,
          platform: navigator.platform,
          user_agent: navigator.userAgent,
        },
      }),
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
          setMessage(
            json.message ??
              (json.amountMismatch
                ? "Le montant renvoyé ne correspond pas à la session. Le séjour n'est pas marqué confirmé."
                : "AlyaTrip n'a pas confirmé ce séjour."),
          );
          return;
        }
        setBookingId(json.bookingId);
        setMessage("Séjour confirmé. Le dossier est enregistré.");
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
      <h1 className="text-[26px] font-bold text-ink-950">
        {shownFailed ? "Paiement incomplet" : "Hôtel"}
      </h1>
      <p className="mt-3 text-[15px] text-ink-600">{shownMessage}</p>
      {bookingId ? (
        <p className="mt-4 font-mono text-[13px] text-ink-800">Réservation {bookingId}</p>
      ) : null}
      <Link href="/booking/hotels" className="mt-8 inline-block text-[14px] font-medium text-ink-900">
        Retour aux hôtels
      </Link>
    </div>
  );
}

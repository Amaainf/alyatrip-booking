"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";

const PAY_KEY = "alya-hotel-pay";

interface PaySession {
  prebookId?: string;
  transactionId?: string;
  clientReference?: string;
  holder?: { firstName: string; lastName: string; email: string; phone: string };
}

export default function HotelConfirmation() {
  const params = useSearchParams();
  const [message, setMessage] = useState("Confirmation de la réservation…");
  const [bookingId, setBookingId] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const redirect = params.get("redirect_status");
    if (redirect && redirect !== "succeeded") {
      setFailed(true);
      setMessage("Le paiement Stripe n’a pas abouti.");
      return;
    }

    let pay: PaySession | null = null;
    try {
      const stored = sessionStorage.getItem(PAY_KEY);
      pay = stored ? (JSON.parse(stored) as PaySession) : null;
    } catch {
      pay = null;
    }

    const prebookId = params.get("prebookId") || pay?.prebookId;
    const clientReference = params.get("clientReference") || pay?.clientReference;
    const holder = pay?.holder;
    if (!prebookId || !clientReference || !pay?.transactionId || !holder) {
      setFailed(true);
      setMessage("Paiement introuvable. Reprenez la chambre.");
      return;
    }

    let cancelled = false;
    fetch("/api/checkout/book", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        prebookId,
        clientReference,
        transactionId: pay.transactionId,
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
        if (!res.ok) throw new Error(json.message ?? "Réservation refusée");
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
  }, [params]);

  return (
    <div className="mx-auto max-w-[640px] px-4 py-16 text-center">
      <h1 className="text-[26px] font-bold text-ink-950">
        {failed ? "Paiement incomplet" : "Hôtel"}
      </h1>
      <p className="mt-3 text-[15px] text-ink-600">{message}</p>
      {bookingId ? (
        <p className="mt-4 font-mono text-[13px] text-ink-800">Réservation {bookingId}</p>
      ) : null}
      <Link href="/booking/hotels" className="mt-8 inline-block text-[14px] font-medium text-ink-900">
        Retour aux hôtels
      </Link>
    </div>
  );
}

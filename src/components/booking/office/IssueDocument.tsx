"use client";

import { useState } from "react";

const BOOKING = [
  ["confirmation", "Confirmation"],
  ["receipt", "Reçu"],
  ["invoice", "Facture"],
  ["refund", "Remboursement"],
] as const;

export function IssueDocument({
  bookingId,
  product,
}: {
  bookingId: string;
  product: "stay" | "flight" | "voucher";
}) {
  const kinds = product === "voucher" ? ([["voucher", "Bon"]] as const) : BOOKING;
  const [message, setMessage] = useState("");
  const [docId, setDocId] = useState("");
  const [busy, setBusy] = useState(false);

  async function issue(kind: string, locale: "fr" | "en") {
    setBusy(true);
    setMessage("");
    setDocId("");
    try {
      const res = await fetch("/api/office/documents", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ bookingId, product, kind, locale }),
      });
      const body = (await res.json()) as {
        ok?: boolean;
        doc?: { docId?: string; number?: string; heading?: string; kind?: string };
        error?: { message?: string; missing?: string[] };
      };
      if (!body.ok) {
        const missing = body.error?.missing?.length ? ` ${body.error.missing.join(", ")}` : "";
        setMessage(`${body.error?.message || "Document refusé."}${missing}`);
        return;
      }
      setDocId(body.doc?.docId || "");
      setMessage(`${body.doc?.heading || body.doc?.kind || "Document"} ${body.doc?.number || ""}`.trim());
    } catch {
      setMessage("Le document n'a pas pu être préparé.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="no-print mt-4">
      <h2 className="text-[16px] font-semibold text-ink-950">PDF</h2>
      <p className="mt-1 max-w-3xl text-[13px] text-ink-500">
        Français et anglais. L&apos;arabe n&apos;est pas généré : la police PDF intégrée ne contient pas les glyphes arabes.
      </p>
      <div className="mt-2 flex flex-wrap gap-2">
        {kinds.map(([kind, label]) => (
          <span key={kind} className="flex gap-1">
            <button type="button" disabled={busy} className="rounded-lg border border-ink-200 bg-white px-3 py-2 text-[13px]" onClick={() => issue(kind, "fr")}>
              {label} FR
            </button>
            <button type="button" disabled={busy} className="rounded-lg border border-ink-200 bg-white px-3 py-2 text-[13px]" onClick={() => issue(kind, "en")}>
              {label} EN
            </button>
          </span>
        ))}
      </div>
      {message ? <p className="mt-2 text-[14px] text-ink-800">{message}</p> : null}
      {docId ? (
        <a className="mt-2 inline-block text-[14px] font-medium" href={`/api/office/documents/${docId}/pdf`}>
          Télécharger le PDF
        </a>
      ) : null}
    </section>
  );
}

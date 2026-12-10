"use client";

import { useState } from "react";
import { useAction } from "@/hooks/useAction";

export function StayAmendForm({
  bookingId,
  guest,
  email,
  production,
  writesOpen,
}: {
  bookingId: string;
  guest: string;
  email: string;
  production: boolean;
  writesOpen: boolean;
}) {
  const action = useAction();
  const [open, setOpen] = useState(false);
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [nextEmail, setNextEmail] = useState(email);
  const [phone, setPhone] = useState("");
  const [confirmText, setConfirmText] = useState("");

  async function confirm() {
    if (action.pending || !writesOpen) return;
    await action.submit(`/api/ops/stays/${encodeURIComponent(bookingId)}/amend`, {
      firstName,
      lastName,
      email: nextEmail,
      phone: phone || undefined,
      confirmText: production ? confirmText : undefined,
    });
  }

  return (
    <section className="mt-6">
      <h2 className="text-[16px] font-semibold text-ink-950">Nom du titulaire</h2>
      <p className="mt-1 text-[13px] text-ink-500">
        PUT /bookings/{"{id}"}/amend. Le nom actuel est {guest || "—"}. Le vol n&apos;a pas d&apos;endpoint de modification de passager.
      </p>
      {writesOpen ? null : (
        <p className="mt-2 text-[14px] text-ink-700">Modification indisponible : sandbox et simulation sont requis.</p>
      )}
      {!open ? (
        <button
          type="button"
          className="mt-3 rounded-lg border border-ink-300 px-4 py-2 text-[14px] text-ink-950 disabled:opacity-50"
          disabled={!writesOpen || action.pending}
          onClick={() => setOpen(true)}
        >
          Modifier le titulaire
        </button>
      ) : (
        <div className="mt-3 rounded-xl border border-ink-200 bg-white p-4">
          <p className="text-[14px] text-ink-700">
            Vérifiez le nouveau nom. La simulation n&apos;écrit rien chez AlyaTrip et ne confirme un changement que si le fournisseur le renvoie.
          </p>
          <div className="mt-3 grid gap-2 sm:grid-cols-2">
            <input className="rounded-lg border border-ink-200 px-3 py-2 text-[14px]" value={firstName} onChange={(event) => setFirstName(event.target.value)} placeholder="Prénom" autoComplete="off" />
            <input className="rounded-lg border border-ink-200 px-3 py-2 text-[14px]" value={lastName} onChange={(event) => setLastName(event.target.value)} placeholder="Nom" autoComplete="off" />
            <input className="rounded-lg border border-ink-200 px-3 py-2 text-[14px] sm:col-span-2" value={nextEmail} onChange={(event) => setNextEmail(event.target.value)} placeholder="E-mail" autoComplete="off" />
            <input className="rounded-lg border border-ink-200 px-3 py-2 text-[14px] sm:col-span-2" value={phone} onChange={(event) => setPhone(event.target.value)} placeholder="Téléphone, facultatif" autoComplete="off" />
          </div>
          {production ? (
            <label className="mt-3 block text-[13px] text-ink-700">
              Saisissez {bookingId}
              <input className="mt-1 w-full rounded-lg border border-ink-200 px-3 py-2 text-[14px]" value={confirmText} onChange={(event) => setConfirmText(event.target.value)} autoComplete="off" />
            </label>
          ) : null}
          <div className="mt-3 flex gap-2">
            <button type="button" className="rounded-lg border border-ink-300 px-4 py-2 text-[14px] disabled:opacity-50" disabled={action.pending} onClick={() => void confirm()}>
              {action.pending ? "En cours…" : "Confirmer la modification"}
            </button>
            <button type="button" className="rounded-lg px-4 py-2 text-[14px] text-ink-500" disabled={action.pending} onClick={() => setOpen(false)}>
              Retour
            </button>
          </div>
        </div>
      )}
      {action.error ? <p className="mt-3 text-[14px] text-rose-700">{action.error}</p> : null}
      {action.success ? <p className="mt-3 text-[14px] text-ink-950">{action.success}</p> : null}
      {action.auditLogId ? <p className="mt-1 text-[12px] text-ink-500">Audit {action.auditLogId}</p> : null}
    </section>
  );
}

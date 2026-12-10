"use client";

import { useState } from "react";
import { useAction } from "@/hooks/useAction";

const field = "rounded-lg border border-ink-200 bg-white px-3 py-2 text-[14px] text-ink-950";

export function LoyaltyForm({
  canWrite,
  writesOpen,
  currentStatus,
  currentRate,
}: {
  canWrite: boolean;
  writesOpen: boolean;
  currentStatus: string;
  currentRate: string;
}) {
  const action = useAction();
  const [status, setStatus] = useState(currentStatus === "enabled" || currentStatus === "disabled" ? currentStatus : "");
  const [rate, setRate] = useState(currentRate);
  const [open, setOpen] = useState(false);

  async function confirm() {
    if (action.pending || !canWrite || !writesOpen) return;
    const cashbackRate = Number(rate);
    await action.submit("/api/ops/loyalty", { status, cashbackRate });
  }

  if (!canWrite) {
    return <p className="mt-3 text-[14px] text-ink-500">La modification du programme est réservée à un administrateur.</p>;
  }
  if (!writesOpen) {
    return <p className="mt-3 text-[14px] text-ink-700">Enregistrement indisponible : sandbox et simulation sont requis.</p>;
  }

  return (
    <div className="mt-4">
      {!open ? (
        <button type="button" className="rounded-lg border border-ink-300 px-4 py-2 text-[14px]" onClick={() => setOpen(true)}>
          Modifier le programme
        </button>
      ) : (
        <div className="rounded-xl border border-ink-200 bg-white p-4">
          <p className="text-[14px] text-ink-700">PUT /loyalties. La confirmation affiche la réponse du fournisseur, pas un état local.</p>
          <div className="mt-3 flex flex-wrap gap-2">
            <select className={field} value={status} onChange={(event) => setStatus(event.target.value)}>
              <option value="">Statut</option>
              <option value="enabled">enabled</option>
              <option value="disabled">disabled</option>
            </select>
            <input className={field} value={rate} onChange={(event) => setRate(event.target.value)} placeholder="Taux, ex. 0.1" inputMode="decimal" />
          </div>
          <button type="button" className="mt-3 rounded-lg bg-ink-950 px-4 py-2 text-[14px] text-white disabled:opacity-50" disabled={action.pending || !status} onClick={() => void confirm()}>
            {action.pending ? "En cours…" : "Enregistrer"}
          </button>
        </div>
      )}
      {action.error ? <p className="mt-3 text-[14px] text-rose-700">{action.error}</p> : null}
      {action.success ? <p className="mt-3 text-[14px] text-ink-950">{action.success}</p> : null}
      {action.auditLogId ? <p className="mt-1 text-[12px] text-ink-500">Audit {action.auditLogId}</p> : null}
    </div>
  );
}

export function SupplyForm({
  canWrite,
  writesOpen,
  current,
}: {
  canWrite: boolean;
  writesOpen: boolean;
  current: boolean | null;
}) {
  const action = useAction();
  const [value, setValue] = useState(current === null ? "" : current ? "true" : "false");
  const [open, setOpen] = useState(false);

  async function confirm() {
    if (action.pending || !canWrite || !writesOpen || value === "") return;
    await action.submit("/api/ops/supply", { advancedAccessibility: value === "true" });
  }

  if (!canWrite) {
    return <p className="mt-3 text-[14px] text-ink-500">La modification est réservée à un administrateur.</p>;
  }
  if (!writesOpen) {
    return <p className="mt-3 text-[14px] text-ink-700">Enregistrement indisponible : sandbox et simulation sont requis.</p>;
  }

  return (
    <div className="mt-4">
      <p className="text-[14px] text-ink-700">
        Accessibilité avancée : {current === null ? "non renvoyée" : current ? "oui" : "non"}.
      </p>
      {!open ? (
        <button type="button" className="mt-3 rounded-lg border border-ink-300 px-4 py-2 text-[14px]" onClick={() => setOpen(true)}>
          Modifier
        </button>
      ) : (
        <div className="mt-3 rounded-xl border border-ink-200 bg-white p-4">
          <p className="text-[14px] text-ink-700">PUT /supply-customization. Seul ce champ est envoyé.</p>
          <select className={`${field} mt-3`} value={value} onChange={(event) => setValue(event.target.value)}>
            <option value="">Choisir</option>
            <option value="true">oui</option>
            <option value="false">non</option>
          </select>
          <button type="button" className="mt-3 block rounded-lg bg-ink-950 px-4 py-2 text-[14px] text-white disabled:opacity-50" disabled={action.pending || value === ""} onClick={() => void confirm()}>
            {action.pending ? "En cours…" : "Enregistrer"}
          </button>
        </div>
      )}
      {action.error ? <p className="mt-3 text-[14px] text-rose-700">{action.error}</p> : null}
      {action.success ? <p className="mt-3 text-[14px] text-ink-950">{action.success}</p> : null}
      {action.auditLogId ? <p className="mt-1 text-[12px] text-ink-500">Audit {action.auditLogId}</p> : null}
    </div>
  );
}

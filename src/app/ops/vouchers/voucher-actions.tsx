"use client";

import { useState, type FormEvent } from "react";
import { ActionButton } from "@/components/actions/ActionButton";
import { nextVoucherStatus, voucherCreateCheck } from "@/lib/booking/vouchers";
import { useAction } from "@/hooks/useAction";

const field = "rounded-lg border border-ink-200 bg-white px-3 py-2 text-[14px]";

export function VoucherCreateForm({ production, writesOpen }: { production: boolean; writesOpen: boolean }) {
  const action = useAction();
  const [confirmText, setConfirmText] = useState("");
  const [draft, setDraft] = useState<ReturnType<typeof voucherCreateCheck> | null>(null);
  const [invalid, setInvalid] = useState("");

  function read(form: FormData) {
    return voucherCreateCheck({
      voucher_code: String(form.get("voucher_code") ?? ""),
      discount_type: String(form.get("discount_type") ?? ""),
      discount_value: Number(form.get("discount_value")),
      minimum_spend: Number(form.get("minimum_spend")),
      maximum_discount_amount: Number(form.get("maximum_discount_amount")),
      usages_limit: Number(form.get("usages_limit")),
      currency: String(form.get("currency") ?? ""),
      validity_start: String(form.get("validity_start") ?? ""),
      validity_end: String(form.get("validity_end") ?? ""),
      description: String(form.get("description") ?? ""),
    });
  }

  function review(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (action.pending || !writesOpen) return;
    const checked = read(new FormData(event.currentTarget));
    if (!checked.ok) {
      setDraft(null);
      setInvalid(checked.message);
      return;
    }
    setInvalid("");
    setDraft(checked);
  }

  async function confirm() {
    if (action.pending || !writesOpen || !draft?.ok) return;
    await action.submit("/api/ops/vouchers", {
      ...draft.value,
      confirmText: production ? confirmText : undefined,
    });
  }

  const summary = draft?.ok ? draft.value : null;

  return (
    <form onSubmit={review} className="mt-4 grid gap-2 sm:grid-cols-2">
      <p className="text-[13px] text-ink-500 sm:col-span-2">Création inactive. Simulation : Nuitée ne crée pas le bon.</p>
      {!writesOpen ? <p className="text-[14px] text-rose-700 sm:col-span-2">Écriture fermée hors sandbox ou hors DRY_RUN.</p> : null}
      <input className={field} name="voucher_code" placeholder="Code" required />
      <input className={field} name="discount_type" placeholder="Type, ex. percentage" required />
      <input className={field} name="discount_value" type="number" min="0" step="any" placeholder="Valeur" required />
      <input className={field} name="minimum_spend" type="number" min="0" step="any" placeholder="Minimum" required />
      <input className={field} name="maximum_discount_amount" type="number" min="0" step="any" placeholder="Plafond" required />
      <input className={field} name="usages_limit" type="number" min="0" step="1" placeholder="Usages" required />
      <input className={field} name="currency" placeholder="Devise" maxLength={3} required />
      <input className={field} name="validity_start" type="date" required />
      <input className={field} name="validity_end" type="date" required />
      <input className={`${field} sm:col-span-2`} name="description" placeholder="Description, facultative" />
      {production ? (
        <input
          className={field}
          value={confirmText}
          onChange={(event) => setConfirmText(event.target.value)}
          placeholder="Saisir le code pour confirmer"
          autoComplete="off"
        />
      ) : null}
      <button className="rounded-lg border border-ink-200 bg-white px-4 py-2 text-[14px] disabled:opacity-50" type="submit" disabled={action.pending || !writesOpen}>
        Récapitulatif
      </button>
      {invalid ? <p className="text-[14px] text-rose-700 sm:col-span-2">{invalid}</p> : null}
      {summary ? (
        <div className="rounded-xl border border-ink-200 bg-white p-3 text-[13px] text-ink-800 sm:col-span-2">
          <p>{summary.voucher_code} · {summary.discount_type} · {summary.discount_value} {summary.currency}</p>
          <p>Minimum {summary.minimum_spend} · plafond {summary.maximum_discount_amount} · {summary.usages_limit} usages</p>
          <p>{summary.validity_start} → {summary.validity_end} · statut {summary.status}</p>
          <button className="mt-2 rounded-lg bg-ink-950 px-4 py-2 text-[14px] text-white disabled:opacity-50" type="button" disabled={action.pending || !writesOpen} onClick={() => void confirm()}>
            {action.pending ? "En cours…" : "Confirmer la simulation"}
          </button>
        </div>
      ) : null}
      {action.error ? <p className="text-[14px] text-rose-700 sm:col-span-2">{action.error}</p> : null}
      {action.success ? <p className="text-[14px] text-ink-950 sm:col-span-2">{action.success}</p> : null}
      {action.auditLogId ? <p className="text-[12px] text-ink-500 sm:col-span-2">Audit {action.auditLogId}</p> : null}
    </form>
  );
}

export function VoucherStatusButton({
  id,
  code,
  status,
  production,
}: {
  id: string;
  code: string;
  status: string;
  production: boolean;
}) {
  const next = nextVoucherStatus(status);
  if (!next) return <span className="text-ink-400">Statut hors contrat</span>;
  return (
    <ActionButton
      endpoint={`/api/ops/vouchers/${encodeURIComponent(id)}/status`}
      method="PUT"
      label={status === "active" ? "Désactiver" : "Activer"}
      confirmLabel={status === "active" ? "Confirmer la désactivation" : "Confirmer l'activation"}
      consequences={`Le statut passera de ${status || "inconnu"} à ${next}. En simulation, Nuitée ne reçoit rien.`}
      targetLabel={code || id}
      targetId={id}
      production={production}
      tone="neutral"
      extraBody={{ status: next }}
      details={[
        { label: "Statut actuel", value: status || "—" },
        { label: "Nouveau statut", value: next },
      ]}
    />
  );
}

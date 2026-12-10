"use client";

import { useState } from "react";
import { useAction } from "@/hooks/useAction";

export interface ActionDetail {
  label: string;
  value: string;
}

export function ActionButton({
  endpoint,
  method = "POST",
  label,
  confirmLabel,
  consequences,
  targetLabel,
  details,
  targetId,
  production,
  requireCheckbox,
  checkboxLabel,
  extraBody,
  tone = "danger",
}: {
  endpoint: string;
  method?: "POST" | "PUT";
  label: string;
  confirmLabel: string;
  consequences: string;
  targetLabel: string;
  details: ActionDetail[];
  targetId: string;
  production: boolean;
  requireCheckbox?: boolean;
  checkboxLabel?: string;
  extraBody?: Record<string, string>;
  tone?: "danger" | "neutral";
}) {
  const action = useAction();
  const [open, setOpen] = useState(false);
  const [checked, setChecked] = useState(false);
  const [confirmText, setConfirmText] = useState("");

  async function confirm() {
    if (action.pending) return;
    if (requireCheckbox && !checked) return;
    await action.submit(endpoint, {
      ...extraBody,
      confirm: requireCheckbox ? "yes" : undefined,
      confirmText: production ? confirmText : undefined,
    }, method);
  }

  const buttonClass =
    tone === "danger"
      ? "rounded-lg border border-rose-300 px-4 py-2 text-[14px] text-rose-700 disabled:opacity-50"
      : "rounded-lg border border-ink-300 px-4 py-2 text-[14px] text-ink-950 disabled:opacity-50";

  return (
    <div className="mt-4">
      {!open ? (
        <button type="button" className={buttonClass} onClick={() => setOpen(true)} disabled={action.pending}>
          {label}
        </button>
      ) : (
        <div className="rounded-xl border border-ink-200 bg-white p-4">
          <p className="text-[14px] font-medium text-ink-950">{targetLabel}</p>
          <p className="mt-2 text-[14px] text-ink-700">{consequences}</p>
          <dl className="mt-3">
            {details.map((detail) => (
              <div key={detail.label} className="flex justify-between gap-4 py-1 text-[13px]">
                <dt className="text-ink-500">{detail.label}</dt>
                <dd className="text-right text-ink-950">{detail.value || "—"}</dd>
              </div>
            ))}
          </dl>
          {requireCheckbox ? (
            <label className="mt-3 flex items-center gap-2 text-[14px] text-ink-700">
              <input
                type="checkbox"
                checked={checked}
                onChange={(event) => setChecked(event.target.checked)}
              />
              {checkboxLabel}
            </label>
          ) : null}
          {production ? (
            <label className="mt-3 block text-[13px] text-ink-700">
              Saisissez l&apos;identifiant <span className="font-medium">{targetId}</span> pour confirmer.
              <input
                className="mt-1 w-full rounded-lg border border-ink-200 px-3 py-2 text-[14px]"
                value={confirmText}
                onChange={(event) => setConfirmText(event.target.value)}
                autoComplete="off"
              />
            </label>
          ) : null}
          <div className="mt-3 flex gap-2">
            <button
              type="button"
              className={buttonClass}
              disabled={action.pending || (requireCheckbox && !checked)}
              onClick={() => void confirm()}
            >
              {action.pending ? "En cours…" : confirmLabel}
            </button>
            <button
              type="button"
              className="rounded-lg px-4 py-2 text-[14px] text-ink-500"
              disabled={action.pending}
              onClick={() => setOpen(false)}
            >
              Retour
            </button>
          </div>
        </div>
      )}
      {action.error ? <p className="mt-3 text-[14px] text-rose-700">{action.error}</p> : null}
      {action.success ? <p className="mt-3 text-[14px] text-ink-950">{action.success}</p> : null}
      {action.auditLogId ? (
        <p className="mt-1 text-[12px] text-ink-500">Audit {action.auditLogId}</p>
      ) : null}
      {action.requestId ? (
        <p className="mt-1 text-[12px] text-ink-500">Requête {action.requestId}</p>
      ) : null}
    </div>
  );
}

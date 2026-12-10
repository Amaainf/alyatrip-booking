"use client";

import { useState } from "react";
import { useAction } from "@/hooks/useAction";

const SOFTENED = ["access", "outdoor_negated", "bed_count", "bedrooms"];

export function ScoringForm({
  weights,
  softened,
  autoThreshold,
  writesOpen,
}: {
  weights: { label: string; value: string }[];
  softened: string[];
  autoThreshold: string;
  writesOpen: boolean;
}) {
  const action = useAction();
  const [values, setValues] = useState<Record<string, string>>(
    Object.fromEntries(weights.map((field) => [field.label, field.value])),
  );
  const [soft, setSoft] = useState<string[]>(softened);
  const [threshold, setThreshold] = useState(autoThreshold);
  const [invalid, setInvalid] = useState("");

  async function save() {
    if (action.pending || !writesOpen) return;
    const parsed: Record<string, number> = {};
    for (const field of weights) {
      const number = Number(values[field.label]);
      if (!Number.isFinite(number)) {
        setInvalid("Chaque poids doit être un nombre.");
        return;
      }
      parsed[field.label] = number;
    }
    setInvalid("");
    await action.submit("/api/ops/matching/scoring", {
      weights: parsed,
      softened: soft,
      autoThreshold: threshold === "" ? undefined : Number(threshold),
    });
  }

  if (!writesOpen) {
    return <p className="mt-3 text-[14px] text-ink-700">Enregistrement indisponible : sandbox et simulation sont requis.</p>;
  }

  return (
    <div className="mt-4 rounded-xl border border-ink-200 bg-white p-4">
      <p className="text-[14px] text-ink-700">
        PUT /rooms/match/async/scoring-profile. Seuls les poids déjà renvoyés sont renvoyés. La simulation n&apos;enregistre rien chez AlyaTrip.
      </p>
      <div className="mt-3 grid gap-2 sm:grid-cols-2">
        {weights.map((field) => (
          <label key={field.label} className="text-[13px] text-ink-700">
            {field.label}
            <input
              className="mt-1 w-full rounded-lg border border-ink-200 px-3 py-2 text-[14px]"
              value={values[field.label] ?? ""}
              onChange={(event) => setValues((current) => ({ ...current, [field.label]: event.target.value }))}
            />
          </label>
        ))}
      </div>
      <div className="mt-3 flex flex-wrap gap-3">
        {SOFTENED.map((item) => (
          <label key={item} className="flex items-center gap-2 text-[13px] text-ink-700">
            <input
              type="checkbox"
              checked={soft.includes(item)}
              onChange={(event) =>
                setSoft((current) =>
                  event.target.checked ? [...current, item] : current.filter((value) => value !== item),
                )
              }
            />
            {item}
          </label>
        ))}
      </div>
      {autoThreshold ? (
        <label className="mt-3 block text-[13px] text-ink-700">
          autoThreshold
          <input
            className="mt-1 w-full max-w-xs rounded-lg border border-ink-200 px-3 py-2 text-[14px]"
            value={threshold}
            onChange={(event) => setThreshold(event.target.value)}
          />
        </label>
      ) : null}
      <button
        type="button"
        className="mt-3 rounded-lg bg-ink-950 px-4 py-2 text-[14px] text-white disabled:opacity-50"
        disabled={action.pending}
        onClick={() => void save()}
      >
        {action.pending ? "En cours…" : "Enregistrer la simulation"}
      </button>
      {invalid ? <p className="mt-3 text-[14px] text-rose-700">{invalid}</p> : null}
      {action.error ? <p className="mt-3 text-[14px] text-rose-700">{action.error}</p> : null}
      {action.success ? <p className="mt-3 text-[14px] text-ink-950">{action.success}</p> : null}
      {action.auditLogId ? <p className="mt-1 text-[12px] text-ink-500">Audit {action.auditLogId}</p> : null}
    </div>
  );
}

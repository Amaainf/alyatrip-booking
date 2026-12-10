"use client";

import { useEffect, useState } from "react";
import { pollDelay, shouldPoll, type JobView } from "@/lib/booking/matching";

export function JobPoll({
  jobId,
  kind,
  initial,
  initialResult,
}: {
  jobId: string;
  kind: "hotel" | "room";
  initial: JobView;
  initialResult: string;
}) {
  const [view, setView] = useState(initial);
  const [result, setResult] = useState(initialResult);
  const [error, setError] = useState("");
  const [polling, setPolling] = useState(shouldPoll(initial.status, 0));

  useEffect(() => {
    if (!polling) return;
    let attempts = 0;
    let timer = 0;
    let stopped = false;

    async function tick() {
      attempts += 1;
      try {
        const response = await fetch(
          `/api/ops/matching/jobs/${encodeURIComponent(jobId)}?kind=${kind}`,
        );
        const json = (await response.json()) as { view?: JobView; result?: string; error?: { message?: string } };
        if (stopped) return;
        if (!response.ok || !json.view) {
          setError(json.error?.message || "Le statut n'a pas pu être relu.");
          setPolling(false);
          return;
        }
        setView(json.view);
        if (json.result) setResult(json.result);
        if (!shouldPoll(json.view.status, attempts)) {
          setPolling(false);
          return;
        }
        timer = window.setTimeout(() => void tick(), pollDelay(attempts));
      } catch {
        if (stopped) return;
        setError("Réseau indisponible. Utilisez Actualiser.");
        setPolling(false);
      }
    }

    timer = window.setTimeout(() => void tick(), pollDelay(1));
    return () => {
      stopped = true;
      window.clearTimeout(timer);
    };
  }, [jobId, kind, polling]);

  return (
    <div className="mt-4 rounded-xl border border-ink-200 bg-white p-4">
      <p className="text-[14px] text-ink-950">Statut : {view.status}</p>
      {polling ? <p className="mt-1 text-[13px] text-ink-500">Actualisation automatique tant que le statut est en cours.</p> : null}
      {view.dates.length > 0 ? (
        <ul className="mt-2 text-[13px] text-ink-700">
          {view.dates.map((field) => (
            <li key={field.label}>{field.label} : {field.value}</li>
          ))}
        </ul>
      ) : (
        <p className="mt-2 text-[13px] text-ink-500">Aucune date renvoyée.</p>
      )}
      {view.error ? <p className="mt-2 text-[14px] text-rose-700">{view.error}</p> : null}
      {error ? <p className="mt-2 text-[14px] text-rose-700">{error}</p> : null}
      {result ? <pre className="mt-3 overflow-x-auto whitespace-pre-wrap text-[12px] text-ink-700">{result}</pre> : <p className="mt-3 text-[13px] text-ink-500">Aucun résultat renvoyé.</p>}
    </div>
  );
}

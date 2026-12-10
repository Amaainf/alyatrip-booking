"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { isSimulatedNuiteeBody } from "@/lib/booking/step1";

export interface ActionResponse {
  ok: boolean;
  auditLogId?: string;
  status?: string;
  data?: unknown;
  error?: { httpStatus?: number; code?: string; message?: string; requestId?: string };
}

export function useAction() {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [auditLogId, setAuditLogId] = useState<string | null>(null);
  const [requestId, setRequestId] = useState<string | null>(null);

  async function submit(url: string, body: unknown, method = "POST") {
    if (pending) return null;
    setPending(true);
    setError(null);
    setSuccess(null);
    try {
      const res = await fetch(url, {
        method,
        headers: { "content-type": "application/json" },
        body: JSON.stringify(body),
      });
      const json = (await res.json().catch(() => null)) as ActionResponse | null;
      if (!json || json.ok !== true) {
        setError(json?.error?.message || "Action refusée.");
        setAuditLogId(json?.auditLogId ?? null);
        setRequestId(json?.error?.requestId ?? null);
        return json;
      }
      const simulated = json.status === "DRY_RUN" || isSimulatedNuiteeBody(json.data);
      setSuccess(
        simulated
          ? "Simulation enregistrée. Nuitée n'a pas confirmé cette opération."
          : "Action enregistrée.",
      );
      setAuditLogId(json.auditLogId ?? null);
      setRequestId(null);
      router.refresh();
      return json;
    } catch {
      setError("La requête n'a pas abouti.");
      return null;
    } finally {
      setPending(false);
    }
  }

  return { pending, error, success, auditLogId, requestId, submit };
}

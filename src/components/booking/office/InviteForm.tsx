"use client";

import { useState } from "react";

export function InviteForm() {
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(form: FormData) {
    setBusy(true);
    setMessage("");
    try {
      const res = await fetch("/api/ops/users/invites", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ email: String(form.get("email") || ""), role: String(form.get("role") || "") }),
      });
      const body = (await res.json()) as { ok?: boolean; email?: string; error?: { message?: string } };
      if (!body.ok) {
        setMessage(body.error?.message || "Invitation refusée.");
        return;
      }
      setMessage(
        body.email === "email_not_configured"
          ? "Invitation enregistrée. L'e-mail n'est pas configuré : aucun jeton n'a été créé ni affiché."
          : "Invitation enregistrée. Le jeton n'est pas affiché ici.",
      );
    } catch {
      setMessage("L'invitation n'a pas pu être enregistrée.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form
      className="mt-4 flex flex-wrap gap-2"
      action={(form) => {
        void submit(form);
      }}
    >
      <input className="rounded-lg border border-ink-200 bg-white px-3 py-2 text-[14px]" name="email" type="email" required placeholder="E-mail" aria-label="E-mail invité" />
      <select className="rounded-lg border border-ink-200 bg-white px-3 py-2 text-[14px]" name="role" defaultValue="AGENT" aria-label="Rôle">
        <option value="AGENT">AGENT</option>
        <option value="SUPERVISOR">SUPERVISOR</option>
        <option value="ADMIN">ADMIN</option>
      </select>
      <button className="rounded-lg border border-ink-200 bg-white px-4 py-2 text-[14px]" type="submit" disabled={busy}>
        Inviter
      </button>
      {message ? <p className="w-full text-[14px] text-ink-700">{message}</p> : null}
    </form>
  );
}

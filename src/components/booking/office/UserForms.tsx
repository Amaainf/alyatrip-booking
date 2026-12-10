"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";

export function UserCreateForm() {
  const router = useRouter();
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setMessage("");
    const form = new FormData(event.currentTarget);
    const res = await fetch("/api/ops/users", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        email: form.get("email"),
        password: form.get("password"),
        role: form.get("role"),
      }),
    });
    const json = (await res.json().catch(() => null)) as { error?: { message?: string } } | null;
    if (!res.ok) {
      setError(json?.error?.message || "Création refusée.");
      return;
    }
    event.currentTarget.reset();
    setMessage("Compte créé. Le mot de passe n'est pas réaffiché.");
    router.refresh();
  }

  return (
    <form onSubmit={(event) => void onSubmit(event)} className="mt-4 grid gap-2 rounded-xl border border-ink-200 bg-white p-4 sm:grid-cols-2">
      <input className="rounded-lg border border-ink-200 px-3 py-2 text-[14px]" name="email" type="email" required placeholder="E-mail" aria-label="E-mail" />
      <input className="rounded-lg border border-ink-200 px-3 py-2 text-[14px]" name="password" type="password" required minLength={12} placeholder="Mot de passe, 12 caractères" aria-label="Mot de passe" />
      <select className="rounded-lg border border-ink-200 px-3 py-2 text-[14px]" name="role" defaultValue="AGENT" aria-label="Rôle">
        <option value="AGENT">AGENT</option>
        <option value="SUPERVISOR">SUPERVISOR</option>
        <option value="ADMIN">ADMIN</option>
      </select>
      <button className="rounded-lg bg-ink-950 px-4 py-2 text-[14px] text-white" type="submit">Créer</button>
      {error ? <p className="text-[14px] text-rose-700 sm:col-span-2">{error}</p> : null}
      {message ? <p className="text-[14px] text-ink-700 sm:col-span-2">{message}</p> : null}
    </form>
  );
}

export function UserAccessForm({ id, role, active }: { id: string; role: string; active: boolean }) {
  const router = useRouter();
  const [error, setError] = useState("");

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    const form = new FormData(event.currentTarget);
    const res = await fetch(`/api/ops/users/${encodeURIComponent(id)}`, {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        role: form.get("role"),
        active: form.get("active") === "true",
      }),
    });
    const json = (await res.json().catch(() => null)) as { error?: { message?: string } } | null;
    if (!res.ok) {
      setError(json?.error?.message || "Modification refusée.");
      return;
    }
    router.refresh();
  }

  return (
    <form onSubmit={(event) => void onSubmit(event)} className="mt-4 flex flex-wrap gap-2">
      <select className="rounded-lg border border-ink-200 bg-white px-3 py-2 text-[14px]" name="role" defaultValue={role} aria-label="Rôle">
        <option value="AGENT">AGENT</option>
        <option value="SUPERVISOR">SUPERVISOR</option>
        <option value="ADMIN">ADMIN</option>
      </select>
      <select className="rounded-lg border border-ink-200 bg-white px-3 py-2 text-[14px]" name="active" defaultValue={active ? "true" : "false"} aria-label="Accès">
        <option value="true">Actif</option>
        <option value="false">Inactif</option>
      </select>
      <button className="rounded-lg bg-ink-950 px-4 py-2 text-[14px] text-white" type="submit">Enregistrer</button>
      {error ? <p className="w-full text-[14px] text-rose-700">{error}</p> : null}
    </form>
  );
}

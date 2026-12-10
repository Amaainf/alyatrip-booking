"use client";

import { useState, type FormEvent } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense } from "react";

function safeNext(value: string | null) {
  if (!value || !value.startsWith("/") || value.startsWith("//")) return "/booking/office";
  if (value.startsWith("/booking/office") || value.startsWith("/ops")) return value;
  return "/booking/office";
}

function LoginForm() {
  const router = useRouter();
  const params = useSearchParams();
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    setPending(true);
    setError(null);
    const form = new FormData(event.currentTarget);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          email: String(form.get("email") ?? ""),
          password: String(form.get("password") ?? ""),
        }),
      });
      const json = (await res.json().catch(() => null)) as { ok?: boolean; error?: { message?: string } } | null;
      if (!res.ok || !json?.ok) {
        setError(json?.error?.message || "Identifiants invalides.");
        return;
      }
      router.push(safeNext(params.get("next")));
      router.refresh();
    } catch {
      setError("La connexion n'a pas abouti.");
    } finally {
      setPending(false);
    }
  }

  return (
    <form onSubmit={(event) => void onSubmit(event)} className="mx-auto mt-16 max-w-sm rounded-xl border border-ink-200 bg-white p-6">
      <h1 className="text-[22px] font-bold text-ink-950">Connexion</h1>
      <label className="mt-4 block text-[13px] text-ink-700">
        E-mail
        <input className="mt-1 w-full rounded-lg border border-ink-200 px-3 py-2 text-[14px]" name="email" type="email" autoComplete="username" required />
      </label>
      <label className="mt-3 block text-[13px] text-ink-700">
        Mot de passe
        <input className="mt-1 w-full rounded-lg border border-ink-200 px-3 py-2 text-[14px]" name="password" type="password" autoComplete="current-password" required />
      </label>
      {error ? <p className="mt-3 text-[14px] text-rose-700">{error}</p> : null}
      <button className="mt-4 w-full rounded-lg bg-ink-950 px-4 py-2 text-[14px] text-white disabled:opacity-50" type="submit" disabled={pending}>
        {pending ? "Connexion…" : "Entrer"}
      </button>
    </form>
  );
}

export default function LoginPage() {
  return (
    <Suspense>
      <LoginForm />
    </Suspense>
  );
}

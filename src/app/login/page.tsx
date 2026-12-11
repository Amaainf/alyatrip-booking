"use client";

import { Suspense, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Building2,
  Lock,
  Mail,
  MapPinned,
  Phone,
  Plane,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import WorldPartnersGlobe from "@/components/booking/WorldPartnersGlobe";

function safeNext(value: string | null) {
  if (!value || !value.startsWith("/") || value.startsWith("//")) return "/booking/office";
  if (value.startsWith("/booking/office") || value.startsWith("/ops")) return value;
  return "/booking/office";
}

const AGENCY = {
  name: "AlyaTrip",
  legal: "Alya Trip · Auto-entreprise · Constantine",
  address: "UV 20 Cité 400 Logts Local 11",
  phone: "+213 550 10 88 56",
  email: "contact@alyatrip.com",
  web: "alyatrip.com",
};

const HOTEL_PARTNERS = [
  { name: "Booking.com", tone: "booking", mark: "B" },
  { name: "Agoda", tone: "agoda", mark: "A" },
  { name: "Expedia", tone: "expedia", mark: "E" },
  { name: "Hotels.com", tone: "hotels", mark: "H" },
  { name: "HotelDZ", tone: "hoteldz", mark: "DZ" },
] as const;

const FLIGHT_PARTNERS = [
  { name: "Amadeus", tone: "amadeus", mark: "1A" },
  { name: "Sabre", tone: "sabre", mark: "1S" },
  { name: "Travelport", tone: "travelport", mark: "1G" },
] as const;

const AIRLINES = [
  { code: "AH", name: "Air Algérie" },
  { code: "TK", name: "Turkish" },
  { code: "QR", name: "Qatar" },
  { code: "EK", name: "Emirates" },
  { code: "AF", name: "Air France" },
  { code: "LH", name: "Lufthansa" },
] as const;

function airlineLogoUrl(code: string) {
  return `https://images.kiwi.com/airlines/64/${code}.png`;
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
      const json = (await res.json().catch(() => null)) as
        | { ok?: boolean; error?: { message?: string } }
        | null;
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
    <form className="login-form" onSubmit={(event) => void onSubmit(event)}>
      <p className="login-kicker">
        <Sparkles className="h-3.5 w-3.5" />
        Back-office sécurisé
      </p>
      <h1>Connexion agence</h1>
      <p className="login-lede">
        Accédez au desk AlyaTrip — hôtels, vols, voyages organisés & Omra.
      </p>

      <label className="login-field">
        <span>E-mail professionnel</span>
        <span className="login-input-wrap">
          <Mail className="login-input-icon" aria-hidden />
          <input
            name="email"
            type="email"
            autoComplete="username"
            required
            placeholder="vous@alyatrip.com"
          />
        </span>
      </label>

      <label className="login-field">
        <span>Mot de passe</span>
        <span className="login-input-wrap">
          <Lock className="login-input-icon" aria-hidden />
          <input
            name="password"
            type="password"
            autoComplete="current-password"
            required
            placeholder="••••••••"
          />
        </span>
      </label>

      {error ? <p className="login-error">{error}</p> : null}

      <button className="login-submit" type="submit" disabled={pending}>
        {pending ? "Connexion…" : "Entrer dans le desk"}
      </button>

      <div className="login-agency-mini">
        <p>
          <MapPinned className="h-3.5 w-3.5" />
          {AGENCY.address}
        </p>
        <p>
          <Phone className="h-3.5 w-3.5" />
          <a href="tel:+213550108856">{AGENCY.phone}</a>
        </p>
        <p>
          <Mail className="h-3.5 w-3.5" />
          <a href="mailto:contact@alyatrip.com">{AGENCY.email}</a>
        </p>
      </div>

      <p className="login-foot-links">
        <Link href="/booking">Retour au site</Link>
        <span aria-hidden>·</span>
        <Link href="/booking/contact">Assistance</Link>
      </p>
    </form>
  );
}

function LoginVisual() {
  return (
    <aside className="login-visual" aria-label="Réseau partenaires AlyaTrip">
      <div className="login-globe-wrap">
        <WorldPartnersGlobe backdrop />
      </div>

      <div className="login-float login-float-mesh">
        <ShieldCheck className="h-4 w-4" />
        <div>
          <strong>Mesh live</strong>
          <span>OTAs · GDS · compagnies</span>
        </div>
      </div>

      <div className="login-float login-float-gds">
        <Plane className="h-4 w-4" />
        <div>
          <strong>Amadeus · Sabre</strong>
          <span>Inventaire aérien GDS</span>
        </div>
      </div>

      <div className="login-float login-float-hotels">
        <Building2 className="h-4 w-4" />
        <div>
          <strong>2M+ établissements</strong>
          <span>Booking · Agoda · Expedia</span>
        </div>
      </div>

      <div className="login-partner-panel">
        <p className="login-partner-label">Partenaires système</p>
        <div className="login-partner-row">
          {FLIGHT_PARTNERS.map((p) => (
            <span key={p.name} className={`tbl-brand-chip is-${p.tone}`} title={p.name}>
              <strong>{p.mark}</strong>
              <em>{p.name}</em>
            </span>
          ))}
        </div>
        <div className="login-partner-row">
          {HOTEL_PARTNERS.map((p) => (
            <span key={p.name} className={`tbl-brand-chip is-${p.tone}`} title={p.name}>
              <strong>{p.mark}</strong>
              <em>{p.name}</em>
            </span>
          ))}
        </div>
        <div className="login-airline-row">
          {AIRLINES.map((a) => (
            <span key={a.code} className="tbl-logo-chip" title={a.name}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={airlineLogoUrl(a.code)}
                alt={a.name}
                width={32}
                height={32}
                loading="lazy"
                onError={(event) => {
                  const parent = event.currentTarget.parentElement;
                  if (parent) parent.dataset.fallback = a.code;
                  event.currentTarget.remove();
                }}
              />
              <em>{a.code}</em>
            </span>
          ))}
        </div>
      </div>
    </aside>
  );
}

export default function LoginPage() {
  return (
    <section className="login-stage">
      <div className="login-shell">
        <div className="login-panel login-panel-form">
          <div className="login-brand-mark">
            <span className="login-brand-badge">A</span>
            <div>
              <strong>{AGENCY.name}</strong>
              <span>{AGENCY.legal}</span>
            </div>
          </div>
          <Suspense
            fallback={
              <div className="login-form">
                <p className="login-lede">Préparation de la connexion…</p>
              </div>
            }
          >
            <LoginForm />
          </Suspense>
        </div>
        <LoginVisual />
      </div>
    </section>
  );
}

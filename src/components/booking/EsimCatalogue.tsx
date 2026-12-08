"use client";

import { useEffect, useState } from "react";
import { AlertCircle, Loader2, Wifi } from "lucide-react";

interface Destination {
  code: string;
  name?: string;
  country?: string;
}

interface Region {
  id: string;
  name?: string;
}

/**
 * The eSIM catalogue, straight from the eSIMly API.
 *
 * The API returns 403 (40301 — "eSIMply API access is not enabled for this
 * account") until the permission is granted, so the panel explains the state
 * instead of showing an empty list.
 */
export default function EsimCatalogue() {
  const [destinations, setDestinations] = useState<Destination[]>([]);
  const [regions, setRegions] = useState<Region[]>([]);
  const [loading, setLoading] = useState(true);
  const [forbidden, setForbidden] = useState(false);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      try {
        const res = await fetch("/api/search/esim");
        const json = await res.json();

        if (cancelled) return;

        if (res.status === 403) {
          setForbidden(true);
          return;
        }
        setDestinations(json.destinations ?? []);
        setRegions(json.regions ?? []);
      } catch {
        /* keep the empty state */
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    load();
    return () => {
      cancelled = true;
    };
  }, []);

  if (loading) {
    return (
      <div className="flex items-center gap-2 py-10 text-[14px] text-ink-400">
        <Loader2 className="h-4 w-4 animate-spin" />
        Loading the eSIM catalogue…
      </div>
    );
  }

  if (forbidden) {
    return (
      <div className="rounded-xl border border-amber-200 bg-amber-50 p-6">
        <div className="flex items-start gap-3">
          <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
          <div>
            <h3 className="text-[15px] font-semibold text-ink-900">
              eSIM access is not enabled on this account yet
            </h3>
            <p className="mt-1.5 text-[13.5px] leading-relaxed text-ink-600">
              The eSIMly API returns{" "}
              <code className="rounded bg-white px-1.5 py-0.5 font-mono text-[12px]">
                40301
              </code>{" "}
              — <em>“eSIMply API access is not enabled for this account”</em>. Ask
              Nuitee to enable <code className="font-mono">users.esimply_access</code>{" "}
              and the catalogue below will fill itself.
            </p>
            <p className="mt-3 font-mono text-[12px] text-ink-500">
              GET /data/esimply/destinations
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="grid gap-8 lg:grid-cols-2">
      <div>
        <h3 className="text-[16px] font-semibold text-ink-900">Destinations</h3>
        <ul className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3">
          {destinations.map((d) => (
            <li
              key={d.code}
              className="flex items-center gap-2 rounded-lg border border-ink-200 bg-white px-3 py-2"
            >
              <Wifi className="h-3.5 w-3.5 shrink-0 text-gold-600" />
              <span className="min-w-0">
                <span className="block font-mono text-[12px] font-semibold text-ink-900">
                  {d.code}
                </span>
                {d.name ? (
                  <span className="block truncate text-[11.5px] text-ink-400">
                    {d.name}
                  </span>
                ) : null}
              </span>
            </li>
          ))}
        </ul>
      </div>

      <div>
        <h3 className="text-[16px] font-semibold text-ink-900">Regions</h3>
        <ul className="mt-4 space-y-2">
          {regions.map((r) => (
            <li
              key={r.id}
              className="rounded-lg border border-ink-200 bg-white px-3 py-2"
            >
              <span className="text-[13.5px] font-medium text-ink-900">
                {r.name ?? r.id}
              </span>
              <span className="ml-2 font-mono text-[11px] text-ink-400">
                {r.id}
              </span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

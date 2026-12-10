"use client";

import { useEffect, useMemo, useState } from "react";
import {
  BedDouble,
  Car,
  Coffee,
  Dumbbell,
  Laptop,
  MapPin,
  PawPrint,
  ShowerHead,
  Sparkles,
  UtensilsCrossed,
  Waves,
  Wifi,
  Zap,
} from "lucide-react";

export interface Facet {
  id: number;
  name: string;
  group: string | null;
  icon: string | null;
}

interface Props {
  value: number[];
  onChange: (ids: number[]) => void;
  minRating: number | null;
  onMinRating: (r: number | null) => void;
  starRating: string | null;
  onStarRating: (s: string | null) => void;
  board: string | null;
  onBoard: (b: string | null) => void;
  refundable: "all" | "yes" | "no";
  onRefundable: (r: "all" | "yes" | "no") => void;
}

const BOARDS: { id: string | null; label: string }[] = [
  { id: null, label: "Toutes" },
  { id: "RO", label: "Chambre seule" },
  { id: "BI", label: "Petit-déjeuner" },
  { id: "HB", label: "Demi-pension" },
  { id: "FB", label: "Pension complète" },
  { id: "AI", label: "Tout compris" },
];

/**
 * Maps a facility name to an icon. The API does not always send an icon
 * field, so the name is matched against a keyword list.
 */
export function facilityIcon(name: string | null, icon: string | null) {
  if (icon) return icon;
  const n = (name ?? "").toLowerCase();

  if (/(wifi|internet)/.test(n)) return "wifi";
  if (/(pool|swim)/.test(n)) return "pool";
  if (/(gym|fitness|spa|wellness)/.test(n)) return "gym";
  if (/(parking|garage)/.test(n)) return "parking";
  if (/(restaurant|bar|dining|breakfast)/.test(n)) return "restaurant";
  if (/(airport|shuttle|transfer)/.test(n)) return "shuttle";
  if (/(pet|dog|cat)/.test(n)) return "pets";
  if (/(beach|sea|ocean)/.test(n)) return "beach";
  if (/(business|meeting|conference)/.test(n)) return "business";
  if (/(wifi|free)/.test(n)) return "free";
  if (/(breakfast)/.test(n)) return "breakfast";
  if (/(air conditioning|a\/c|climate)/.test(n)) return "ac";
  return "default";
}

const ICONS: Record<string, typeof Wifi> = {
  wifi: Wifi,
  pool: Waves,
  gym: Dumbbell,
  parking: Car,
  restaurant: UtensilsCrossed,
  shuttle: Zap,
  pets: PawPrint,
  beach: Sparkles,
  business: Laptop,
  free: Coffee,
  breakfast: Coffee,
  ac: ShowerHead,
  default: BedDouble,
};

export function FacetIcon({
  facility,
  className,
}: {
  facility: Facet;
  className?: string;
}) {
  const key = facilityIcon(facility.name, facility.icon);
  const Icon = ICONS[key] ?? BedDouble;
  return <Icon className={className ?? "h-4 w-4"} />;
}

export default function SearchFilters({
  value,
  onChange,
  minRating,
  onMinRating,
  starRating,
  onStarRating,
  board,
  onBoard,
  refundable,
  onRefundable,
}: Props) {
  const [facilities, setFacilities] = useState<Facet[]>([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      try {
        const res = await fetch("/api/search/hotels/filters");
        const json = await res.json();
        if (!cancelled) setFacilities(json.facilities ?? []);
      } catch {
        /* filters stay empty */
      } finally {
        // Always clear the spinner: guarding this on `cancelled` leaves the
        // page stuck on a loader when the effect is torn down.
        setLoading(false);
      }
    }

    load();
    return () => {
      cancelled = true;
    };
  }, []);

  const selected = useMemo(
    () => new Set(value),
    [value],
  );

  // Only offer amenities that exist in the catalogue, most useful first.
  const popular = useMemo(
    () => facilities.filter((f) => f.id != null).slice(0, 18),
    [facilities],
  );

  function toggle(id: number) {
    onChange(
      selected.has(id) ? value.filter((v) => v !== id) : [...value, id],
    );
  }

  return (
    <aside className="bk-card p-5">
      <div className="flex items-center justify-between">
        <h2 className="flex items-center gap-2 text-[15px] font-semibold text-ink-900">
          <MapPin className="h-4 w-4 text-gold-600" />
          Filtres
        </h2>
        {value.length > 0 ||
        minRating !== null ||
        starRating !== null ||
        board !== null ||
        refundable !== "all" ? (
          <button
            type="button"
            onClick={() => {
              onChange([]);
              onMinRating(null);
              onStarRating(null);
              onBoard(null);
              onRefundable("all");
            }}
            className="text-[12.5px] font-medium text-ink-400 transition hover:text-ink-700"
          >
            Tout effacer
          </button>
        ) : null}
      </div>

      {/* Star rating */}
      <div className="mt-5 border-t border-ink-100 pt-4">
        <p className="text-[11px] font-semibold tracking-[0.1em] text-ink-400 uppercase">
          Étoiles
        </p>
        <div className="mt-2.5 flex flex-wrap gap-2">
          {[null, "5", "4", "3"].map((s) => (
            <button
              key={s ?? "all"}
              type="button"
              onClick={() => onStarRating(s)}
              className={`rounded-lg border px-3 py-1.5 text-[13px] font-medium transition ${
                starRating === s
                  ? "border-ink-900 bg-ink-900 text-white"
                  : "border-ink-200 text-ink-600 hover:border-ink-400"
              }`}
            >
              {s === null ? "Tous" : `${s}★`}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-5 border-t border-ink-100 pt-4">
        <p className="text-[11px] font-semibold tracking-[0.1em] text-ink-400 uppercase">
          Pension
        </p>
        <div className="mt-2.5 flex flex-col gap-1.5">
          {BOARDS.map((b) => (
            <button
              key={b.label}
              type="button"
              onClick={() => onBoard(b.id)}
              className={`rounded-lg border px-3 py-1.5 text-left text-[13px] font-medium transition ${
                board === b.id
                  ? "border-ink-900 bg-ink-900 text-white"
                  : "border-ink-200 text-ink-600 hover:border-ink-400"
              }`}
            >
              {b.label}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-5 border-t border-ink-100 pt-4">
        <p className="text-[11px] font-semibold tracking-[0.1em] text-ink-400 uppercase">
          Remboursable
        </p>
        <div className="mt-2.5 flex flex-wrap gap-2">
          {(
            [
              ["all", "Tous"],
              ["yes", "Oui"],
              ["no", "Non"],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => onRefundable(id)}
              className={`rounded-lg border px-3 py-1.5 text-[13px] font-medium transition ${
                refundable === id
                  ? "border-ink-900 bg-ink-900 text-white"
                  : "border-ink-200 text-ink-600 hover:border-ink-400"
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Guest rating */}
      <div className="mt-5 border-t border-ink-100 pt-4">
        <p className="text-[11px] font-semibold tracking-[0.1em] text-ink-400 uppercase">
          Note clients
        </p>
        <div className="mt-2.5 flex flex-wrap gap-2">
          {[null, 9, 8, 7].map((r) => (
            <button
              key={r ?? "any"}
              type="button"
              onClick={() => onMinRating(r)}
              className={`rounded-lg border px-3 py-1.5 text-[13px] font-medium transition ${
                minRating === r
                  ? "border-ink-900 bg-ink-900 text-white"
                  : "border-ink-200 text-ink-600 hover:border-ink-400"
              }`}
            >
              {r === null ? "Tous" : `${r}+`}
            </button>
          ))}
        </div>
      </div>

      {/* Amenities */}
      <div className="mt-5 border-t border-ink-100 pt-4">
        <p className="text-[11px] font-semibold tracking-[0.1em] text-ink-400 uppercase">
          Équipements
        </p>

        {loading ? (
          <p className="mt-3 text-[13px] text-ink-400">Chargement des équipements…</p>
        ) : popular.length === 0 ? (
          <p className="mt-3 text-[13px] text-ink-400">
            Aucun filtre d’équipement disponible sur ce compte.
          </p>
        ) : (
          <>
            <ul className="mt-3 grid gap-1.5">
              {popular.slice(0, open ? popular.length : 8).map((f) => {
                const id = f.id as number;
                const isOn = selected.has(id);
                return (
                  <li key={id}>
                    <button
                      type="button"
                      onClick={() => toggle(id)}
                      className={`flex w-full items-center gap-2.5 rounded-lg px-2 py-1.5 text-left text-[13px] transition ${
                        isOn
                          ? "bg-ink-900 text-white"
                          : "text-ink-600 hover:bg-ink-50"
                      }`}
                    >
                      <FacetIcon facility={f} className="h-4 w-4 shrink-0" />
                      <span className="truncate">{f.name ?? `Facility ${id}`}</span>
                    </button>
                  </li>
                );
              })}
            </ul>

            {popular.length > 8 ? (
              <button
                type="button"
                onClick={() => setOpen((v) => !v)}
                className="mt-2 text-[12.5px] font-medium text-gold-600 transition hover:text-gold-700"
              >
                {open ? "Show less" : `Show all ${popular.length}`}
              </button>
            ) : null}
          </>
        )}
      </div>
    </aside>
  );
}

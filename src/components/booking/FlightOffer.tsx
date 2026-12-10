"use client";

import { useMemo, useState, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, Plane } from "lucide-react";
import { formatMoney } from "@/lib/booking/stay";
import {
  bagLabel,
  journeyOffers,
  flightGateServerSnapshot,
  flightGateSnapshot,
  saveFlightPick,
  subscribeBrowserStore,
  offerCabin,
  type FlightBag,
  type FlightOfferView,
} from "@/lib/booking/flight-view";

function clock(iso?: string) {
  const m = iso?.match(/T(\d{2}):(\d{2})/);
  return m ? `${m[1]}:${m[2]}` : "—";
}

function day(iso?: string) {
  const m = iso?.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!m) return "";
  const d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  if (Number.isNaN(d.getTime())) return "";
  return new Intl.DateTimeFormat("fr-FR", {
    weekday: "short",
    day: "numeric",
    month: "short",
  }).format(d);
}

function minutes(n?: number) {
  if (typeof n !== "number") return null;
  const h = Math.floor(n / 60);
  const m = n % 60;
  return h > 0 ? `${h}h ${m.toString().padStart(2, "0")}` : `${m} min`;
}

function bagKind(b: FlightBag): "cabin" | "checked" | "personal" | "other" {
  const t = `${b.bagType ?? ""} ${b.description ?? ""}`.toLowerCase();
  if (t.includes("personal")) return "personal";
  if (t.includes("cabin") || t.includes("carry")) return "cabin";
  if (t.includes("checked") || t.includes("hold") || t.includes("soute")) return "checked";
  return "other";
}

function bagKey(b: FlightBag) {
  const price = b.pricing?.display;
  return `${bagKind(b)}-${b.weightKg ?? "x"}-${price?.amount ?? 0}`;
}

function bagPrice(b?: FlightBag) {
  return b?.pricing?.display?.amount ?? 0;
}

function includedHint(offer: FlightOfferView) {
  const kinds = new Set((offer.baggage?.included ?? []).map(bagKind));
  const bits: string[] = [];
  if (kinds.has("cabin")) bits.push("cabine incluse");
  if (kinds.has("checked")) bits.push("soute incluse");
  if (!kinds.has("cabin") && !kinds.has("checked")) bits.push("sans bagage");
  if (offer.terms?.refundable) bits.push("remboursable");
  return bits.join(" · ");
}

const AMENITY: Record<string, string> = {
  meal: "Repas",
  "light meal": "Repas léger",
  "wi-fi": "Wi-Fi",
  wifi: "Wi-Fi",
  "usb-a": "Prise USB",
  streaming: "Streaming",
  "below average legroom": "Espace jambes réduit",
  "seat selection": "Choix du siège",
};

function amenityLabel(name?: string) {
  const key = (name ?? "").trim().toLowerCase();
  return AMENITY[key] ?? name ?? "Extra";
}

function seatText(offer: FlightOfferView) {
  const seat = offer.seats?.seatReservation;
  if (!seat) return null;
  const raw = `${seat.status ?? ""} ${seat.description ?? ""}`.toLowerCase();
  if (raw.includes("included") || raw.includes("free")) return "Siège inclus dans ce tarif";
  return "Siège payant. Son prix n’est pas dans la recherche : il se choisit à la réservation.";
}

function conditionNotes(offer: FlightOfferView) {
  return (offer.terms?.summary ?? [])
    .map((s) => s.message ?? "")
    .filter((m) => /book by|change fee/i.test(m))
    .map((m) =>
      m
        .replace(/^Book by:\s*/i, "À réserver avant le ")
        .replace(/^Change fee:\s*from\s*/i, "Frais de modification dès ")
        .replace(/^Change fee \(before departure\):\s*/i, "Frais avant le départ : ")
        .replace(/^Change fee:\s*/i, "Frais de modification : "),
    );
}

export default function FlightOffer() {
  const router = useRouter();
  const gate = useSyncExternalStore(subscribeBrowserStore, flightGateSnapshot, flightGateServerSnapshot);
  const journey = gate.journey;
  const [pickedOverride, setPickedOverride] = useState<string | undefined>();
  const [pickedTouched, setPickedTouched] = useState(false);
  const pickedId = pickedTouched ? pickedOverride : gate.offerId;
  const [cabinId, setCabinId] = useState("none");
  const [checkedId, setCheckedId] = useState("none");

  const offers = useMemo(() => (journey ? journeyOffers(journey) : []), [journey]);
  const offer = offers.find((o) => o.offerId && o.offerId === pickedId) ?? offers[0];

  const cabinOptions = (offer?.baggage?.paid ?? []).filter((b) => bagKind(b) === "cabin");
  const checkedOptions = (offer?.baggage?.paid ?? []).filter((b) => bagKind(b) === "checked");
  const otherPaid = (offer?.baggage?.paid ?? []).filter(
    (b) => bagKind(b) !== "cabin" && bagKind(b) !== "checked",
  );
  const chosenCabin = cabinOptions.find((b) => bagKey(b) === cabinId);
  const chosenChecked = checkedOptions.find((b) => bagKey(b) === checkedId);

  function chooseFare(id?: string) {
    setPickedTouched(true);
    setPickedOverride(id);
    setCabinId("none");
    setCheckedId("none");
  }

  if (!gate.ready) return null;

  if (!journey || !offer) {
    return (
      <div className="bk-section">
        <p className="text-[15px] text-ink-700">Aucun vol sélectionné.</p>
        <button type="button" onClick={() => router.back()} className="mt-3 text-[14px] font-medium text-ink-900">
          Retour à la recherche
        </button>
      </div>
    );
  }

  const price = offer.pricing?.display;
  const currency = price?.currency;
  const extras = (chosenCabin ? bagPrice(chosenCabin) : 0) + (chosenChecked ? bagPrice(chosenChecked) : 0);
  const total = (price?.total ?? 0) + extras;
  const included = offer.baggage?.included ?? [];
  const amenities = (offer.segmentAmenities ?? [])
    .flatMap((b) => b.amenities ?? [])
    .filter((a) => a.available !== false && (a.name ?? "").toLowerCase() !== "seat selection");
  const first = journey.segments?.[0];
  const last = journey.segments?.[journey.segments.length - 1];

  const trip = journey;
  function pay() {
    saveFlightPick(trip, offer.offerId);
    router.push("/booking/flights/checkout");
  }

  return (
    <div className="mx-auto max-w-[1100px] px-4 py-10 pb-28 sm:px-6">
      <button
        type="button"
        onClick={() => router.back()}
        className="inline-flex items-center gap-1.5 text-[13px] font-medium text-ink-500"
      >
        <ArrowLeft className="h-4 w-4" />
        Recherche
      </button>

      <div className="mt-4 flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-[12px] font-semibold tracking-wide text-ink-400">VOL</p>
          <h1 className="mt-1 text-[26px] font-bold text-ink-950">
            {first?.originCode} → {last?.destinationCode}
          </h1>
          <p className="mt-1 text-[13.5px] text-ink-500">
            {day(first?.departureTime)}
            {minutes(journey.totalDuration?.minutes) ? ` · ${minutes(journey.totalDuration?.minutes)}` : ""}
          </p>
        </div>
        <div className="text-right">
          <p className="text-[22px] font-bold text-ink-950">{formatMoney(total, currency)}</p>
          <button
            type="button"
            onClick={pay}
            className="mt-2 rounded-lg bg-nc-900 px-5 py-2.5 text-[14px] font-semibold text-white"
          >
            Payer
          </button>
        </div>
      </div>

      <section className="mt-6 flex flex-col gap-3">
        {(journey.segments ?? []).map((s, i) => {
          const operated =
            s.carrier?.operatingName && s.carrier.operatingName !== s.carrier.marketingName;
          const leg = journey.legDurations?.find((l) => l.direction === s.direction);
          return (
            <div key={s.segmentKey ?? i} className="rounded-xl border border-ink-200 bg-white p-4">
              <div className="flex flex-wrap items-center gap-3 text-[15px] font-semibold text-ink-900">
                {s.carrier?.marketingLogo ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={s.carrier.marketingLogo} alt="" className="h-6 w-6 object-contain" />
                ) : null}
                <span className="font-mono">{s.originCode}</span>
                <span>{clock(s.departureTime)}</span>
                <Plane className="h-4 w-4 text-ink-400" />
                <span className="font-mono">{s.destinationCode}</span>
                <span>{clock(s.arrivalTime)}</span>
              </div>
              <p className="mt-2 text-[13px] text-ink-500">
                {[s.carrier?.marketingName, s.carrier?.marketingCode, s.flight?.marketingNumber]
                  .filter(Boolean)
                  .join(" ")}
                {s.direction ? ` · ${s.direction === "INBOUND" ? "Retour" : "Aller"}` : ""}
                {minutes(s.duration?.minutes) ? ` · ${minutes(s.duration?.minutes)}` : ""}
                {s.stopCount ? ` · ${s.stopCount} escale` : " · Direct"}
                {leg?.overnightFlight ? " · vol de nuit" : ""}
                {leg?.dayChange ? ` · +${leg.dayChange} jour` : ""}
              </p>
              {operated ? (
                <p className="mt-1 text-[12.5px] text-ink-400">Opéré par {s.carrier?.operatingName}</p>
              ) : null}
            </div>
          );
        })}
      </section>

      <section className="mt-8">
        <h2 className="text-[16px] font-semibold text-ink-900">Choisissez le tarif</h2>
        <div className="mt-3 grid gap-2 sm:grid-cols-2">
          {offers.map((o, i) => {
            const active = o.offerId === offer.offerId;
            const p = o.pricing?.display;
            return (
              <button
                key={o.offerId ?? i}
                type="button"
                onClick={() => chooseFare(o.offerId)}
                className={`rounded-xl border p-3 text-left ${
                  active ? "border-ink-900 bg-ink-900 text-white" : "border-ink-200 bg-white text-ink-800"
                }`}
              >
                <span className="flex items-baseline justify-between gap-3">
                  <span className="text-[14px] font-semibold">{o.fare?.family || offerCabin(o) || "Tarif"}</span>
                  <span className="text-[14px] font-bold">{formatMoney(p?.total, p?.currency)}</span>
                </span>
                <span className={`mt-1 block text-[12px] ${active ? "text-white/80" : "text-ink-500"}`}>
                  {offerCabin(o)}
                  {o.fare?.seatsRemaining != null ? ` · ${o.fare.seatsRemaining} sièges` : ""}
                  {` · ${includedHint(o)}`}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      <section className="mt-6 rounded-xl border border-ink-200 bg-white p-4">
        <h2 className="text-[16px] font-semibold text-ink-900">
          {offer.fare?.family || "Tarif"} — bagages et extras
        </h2>
        <p className="mt-1 text-[13px] text-ink-500">
          {offer.terms?.refundable ? "Remboursable" : "Non remboursable"}
          {" · "}
          {offer.terms?.changeable ? "Modifiable" : "Non modifiable"}
          {price?.base != null ? ` · base ${formatMoney(price.base, currency)}` : ""}
          {price?.taxes != null ? ` · taxes ${formatMoney(price.taxes, currency)}` : ""}
          {price?.fees != null && price.fees > 0 ? ` · frais ${formatMoney(price.fees, currency)}` : ""}
        </p>
        {conditionNotes(offer).map((note) => (
          <p key={note} className="mt-1 text-[12.5px] text-ink-400">
            {note}
          </p>
        ))}

        <div className="mt-4">
          <p className="text-[13px] font-semibold text-ink-900">Inclus</p>
          <ul className="mt-1.5 flex flex-col gap-1 text-[13.5px] text-ink-700">
            {included.length === 0 ? <li>Aucun bagage inclus.</li> : null}
            {included.map((b, i) => (
              <li key={i}>{bagLabel(b.bagType, b.description)}{b.weightKg ? ` · ${b.weightKg} kg` : ""}{b.size ? ` · ${b.size}` : ""}</li>
            ))}
          </ul>
        </div>

        {cabinOptions.length > 0 ? (
          <BagChoice
            title="Bagage cabine"
            value={cabinId}
            onChange={setCabinId}
            options={cabinOptions}
          />
        ) : null}
        {checkedOptions.length > 0 ? (
          <BagChoice
            title="Bagage en soute"
            value={checkedId}
            onChange={setCheckedId}
            options={checkedOptions}
          />
        ) : null}
        {otherPaid.length > 0 ? (
          <ul className="mt-3 text-[13px] text-ink-600">
            {otherPaid.map((b, i) => (
              <li key={i}>
                {bagLabel(b.bagType, b.description)} · {formatMoney(bagPrice(b), b.pricing?.display?.currency)}
              </li>
            ))}
          </ul>
        ) : null}

        <div className="mt-4">
          <p className="text-[13px] font-semibold text-ink-900">Siège et services</p>
          <ul className="mt-1.5 flex flex-col gap-1 text-[13.5px] text-ink-700">
            {seatText(offer) ? <li>{seatText(offer)}</li> : null}
            {amenities.map((a, i) => (
              <li key={`${a.name}-${i}`}>
                {amenityLabel(a.name)}
                {a.chargeable ? " · en supplément, prix à la réservation" : " · inclus"}
              </li>
            ))}
            {!seatText(offer) && amenities.length === 0 ? <li>Aucun extra annoncé pour ce tarif.</li> : null}
          </ul>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-ink-100 pt-3">
          <p className="text-[18px] font-bold text-ink-950">
            {formatMoney(total, currency)}
            <span className="ml-2 text-[12px] font-medium text-ink-400">tarif + bagages choisis</span>
          </p>
          <button
            type="button"
            onClick={pay}
            className="rounded-lg bg-nc-900 px-5 py-2.5 text-[14px] font-medium text-white"
          >
            Payer
          </button>
        </div>
      </section>

      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-ink-200 bg-white px-4 py-3">
        <div className="mx-auto flex max-w-[1100px] items-center justify-between gap-3">
          <p className="text-[16px] font-bold text-ink-950">
            {formatMoney(total, currency)}
            <span className="ml-2 text-[12px] font-medium text-ink-500">
              {offer.fare?.family || "Tarif"}
            </span>
          </p>
          <button
            type="button"
            onClick={pay}
            className="rounded-lg bg-nc-900 px-6 py-3 text-[15px] font-semibold text-white"
          >
            Payer
          </button>
        </div>
      </div>
    </div>
  );
}

function BagChoice({
  title,
  value,
  onChange,
  options,
}: {
  title: string;
  value: string;
  onChange: (id: string) => void;
  options: FlightBag[];
}) {
  return (
    <div className="mt-4">
      <p className="text-[13px] font-semibold text-ink-900">{title}</p>
      <div className="mt-2 flex flex-col gap-1.5">
        <ChoiceRow active={value === "none"} label="Aucun" price="" onClick={() => onChange("none")} />
        {options.map((b) => {
          const id = bagKey(b);
          const price = b.pricing?.display;
          return (
            <ChoiceRow
              key={id}
              active={value === id}
              label={`${bagLabel(b.bagType, b.description)}${b.weightKg ? ` · ${b.weightKg} kg` : ""}`}
              price={formatMoney(price?.amount, price?.currency)}
              onClick={() => onChange(id)}
            />
          );
        })}
      </div>
    </div>
  );
}

function ChoiceRow({
  active,
  label,
  price,
  onClick,
}: {
  active: boolean;
  label: string;
  price: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`flex items-center justify-between rounded-lg border px-3 py-2 text-left text-[13.5px] ${
        active ? "border-ink-900 bg-ink-900 text-white" : "border-ink-200 text-ink-700"
      }`}
    >
      <span>{label}</span>
      {price ? <span className="font-semibold">{price}</span> : null}
    </button>
  );
}

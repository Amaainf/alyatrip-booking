"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Bus,
  CheckCircle2,
  FileText,
  ImagePlus,
  MapPinned,
  MoonStar,
  Plane,
  Plus,
  RefreshCw,
  Ticket,
  Upload,
} from "lucide-react";
import { OfficeTable, StatusText } from "@/components/booking/office/OfficeTable";
import {
  CHILD_AGE_LABEL,
  INFANT_AGE_LABEL,
  formatDzd,
  splitPersonName,
} from "@/lib/travel/pricing";

type Service = "ORGANIZED" | "OMRA";
type Tab = "offers" | "inquiries" | "reservations" | "create";

type Offer = {
  id: string;
  title: string;
  slug: string;
  destination: string;
  country: string;
  transport: string;
  carrierName: string | null;
  hotelName: string | null;
  hotelDistanceMeters: number | null;
  priceAdult: number;
  priceChild: number;
  priceInfant: number;
  published: boolean;
  featured: boolean;
  coverImage: string | null;
  images: string[];
  departures: { id: string; departAt: string; seatsLeft: number; seatsTotal: number; label: string | null }[];
};

type Inquiry = {
  id: string;
  fullName: string;
  phone: string;
  email: string | null;
  status: string;
  adults: number;
  children: number;
  infants: number;
  message: string | null;
  createdAt: string;
  offer: { title: string; slug: string };
  departure: { departAt: string } | null;
};

type Reservation = {
  id: string;
  reference: string;
  fullName: string;
  phone: string;
  email: string | null;
  status: string;
  payMode: string | null;
  amountLabel: string;
  adults: number;
  children: number;
  infants: number;
  createdAt: string;
  offer: { title: string; slug: string };
  departure: { departAt: string };
};

const field =
  "w-full rounded-lg border border-ink-200 bg-white px-3 py-2.5 text-[14px] text-ink-900 outline-none focus:border-[#176b5b]";
const labelCls = "mb-1 block text-[11px] font-semibold tracking-[0.08em] text-ink-400 uppercase";

export function TravelDesk({ service }: { service: Service }) {
  const [tab, setTab] = useState<Tab>("offers");
  const [offers, setOffers] = useState<Offer[]>([]);
  const [inquiries, setInquiries] = useState<Inquiry[]>([]);
  const [reservations, setReservations] = useState<Reservation[]>([]);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [uploads, setUploads] = useState<string[]>([]);
  const isOmra = service === "OMRA";
  const label = isOmra ? "Omra" : "Voyages organisés";
  const Icon = isOmra ? MoonStar : MapPinned;
  const publicBase = isOmra ? "/booking/omra" : "/booking/packages";

  const load = useCallback(async () => {
    const [o, i, r] = await Promise.all([
      fetch(`/api/office/travel/offers?service=${service}`).then((res) => res.json()),
      fetch(`/api/office/travel/inquiries?service=${service}`).then((res) => res.json()),
      fetch(`/api/office/travel/reservations?service=${service}`).then((res) => res.json()),
    ]);
    if (!o.ok) setError(o.error?.message || "Chargement offres impossible.");
    else setError("");
    setOffers(o.offers ?? []);
    setInquiries(i.inquiries ?? []);
    setReservations(r.reservations ?? []);
  }, [service]);

  useEffect(() => {
    // The reload is scheduled in a microtask so the effect itself never
    // performs a synchronous setState (react-hooks/set-state-in-effect).
    const timer = window.setTimeout(() => {
      void load();
    }, 0);
    return () => window.clearTimeout(timer);
  }, [load]);

  const kpis = useMemo(
    () => [
      { label: "Offres", value: offers.length, hint: `${offers.filter((o) => o.published).length} publiées` },
      { label: "Devis", value: inquiries.length, hint: `${inquiries.filter((i) => i.status === "NEW").length} nouveaux` },
      { label: "Réservations", value: reservations.length, hint: `${reservations.filter((r) => r.status === "PENDING").length} en attente` },
      {
        label: "Payées",
        value: reservations.filter((r) => r.status === "PAID").length,
        hint: "Virement ou agence",
      },
    ],
    [offers, inquiries, reservations],
  );

  async function patchInquiry(id: string, status: string) {
    setBusy(true);
    await fetch("/api/office/travel/inquiries", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, status }),
    });
    await load();
    setBusy(false);
  }

  async function patchReservation(id: string, status: string, payMode?: string) {
    setBusy(true);
    await fetch("/api/office/travel/reservations", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, status, payMode }),
    });
    await load();
    setBusy(false);
  }

  async function pdf(source: "inquiry" | "reservation", id: string, kind: string) {
    setBusy(true);
    const res = await fetch("/api/office/travel/documents", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, source, kind, download: true }),
    });
    if (!res.ok) {
      const json = await res.json().catch(() => null);
      setError(json?.error?.message || "PDF impossible.");
      setBusy(false);
      return;
    }
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${kind}-${id}.pdf`;
    a.click();
    URL.revokeObjectURL(url);
    setBusy(false);
  }

  async function toggle(offer: Offer, fieldName: "published" | "featured") {
    setBusy(true);
    await fetch(`/api/office/travel/offers/${offer.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ [fieldName]: !offer[fieldName] }),
    });
    await load();
    setBusy(false);
  }

  async function uploadFiles(files: FileList | null) {
    if (!files?.length) return;
    setBusy(true);
    const urls: string[] = [];
    for (const file of Array.from(files)) {
      const body = new FormData();
      body.set("file", file);
      const up = await fetch("/api/office/travel/upload", { method: "POST", body });
      const json = await up.json();
      if (up.ok && json.url) urls.push(json.url);
    }
    setUploads((prev) => [...prev, ...urls]);
    setBusy(false);
  }

  async function onCreate(form: FormData) {
    setBusy(true);
    setError("");
    const images = [...uploads];
    const coverImage = images[0] || String(form.get("coverImage") || "") || null;
    const payload = {
      service,
      title: String(form.get("title") || ""),
      destination: String(form.get("destination") || ""),
      country: String(form.get("country") || ""),
      transport: String(form.get("transport") || "FLIGHT"),
      carrierName: String(form.get("carrierName") || "") || null,
      hotelName: String(form.get("hotelName") || "") || null,
      hotelDistanceMeters: form.get("hotelDistanceMeters") ? Number(form.get("hotelDistanceMeters")) : null,
      omraCities: String(form.get("omraCities") || "") || null,
      roomType: String(form.get("roomType") || "") || null,
      priceAdult: Number(form.get("priceAdult") || 0),
      priceChild: Number(form.get("priceChild") || 0),
      priceInfant: Number(form.get("priceInfant") || 0),
      summary: String(form.get("summary") || ""),
      description: String(form.get("description") || ""),
      itinerary: String(form.get("itinerary") || ""),
      included: String(form.get("included") || ""),
      excluded: String(form.get("excluded") || ""),
      conditions: String(form.get("conditions") || ""),
      meals: String(form.get("meals") || "") || null,
      guide: String(form.get("guide") || "") || null,
      lodgingNote: String(form.get("lodgingNote") || "") || null,
      coverImage,
      images,
      published: form.get("published") === "on",
      featured: form.get("featured") === "on",
      departures: [
        {
          departAt: String(form.get("departAt") || ""),
          returnAt: String(form.get("returnAt") || "") || null,
          seatsTotal: Number(form.get("seatsTotal") || 20),
          label: String(form.get("depLabel") || "") || null,
        },
      ],
    };
    const res = await fetch("/api/office/travel/offers", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const json = await res.json();
    if (!res.ok || !json.ok) {
      setError(json.error?.message || "Création échouée.");
      setBusy(false);
      return;
    }
    setUploads([]);
    setTab("offers");
    await load();
    setBusy(false);
  }

  const offerRows = offers.map((offer) => ({
    id: offer.id,
    cells: {
      title: (
        <div>
          <p className="font-medium text-ink-900">{offer.title}</p>
          <p className="text-ink-500">{offer.destination}, {offer.country}</p>
        </div>
      ),
      transport: (
        <span className="inline-flex items-center gap-1">
          {offer.transport === "FLIGHT" ? <Plane size={13} /> : <Bus size={13} />}
          {offer.carrierName || offer.transport}
        </span>
      ),
      hotel: offer.hotelName
        ? `${offer.hotelName}${offer.hotelDistanceMeters != null ? ` · ${offer.hotelDistanceMeters} m` : ""}`
        : "—",
      prices: (
        <span>
          A {formatDzd(offer.priceAdult)}
          <br />
          E {formatDzd(offer.priceChild)} · B {formatDzd(offer.priceInfant)}
        </span>
      ),
      seats: offer.departures.map((d) => `${d.seatsLeft}/${d.seatsTotal}`).join(" · ") || "—",
      status: (
        <StatusText
          value={[offer.published ? "Publié" : "Brouillon", offer.featured ? "Home" : ""].filter(Boolean).join(" · ")}
        />
      ),
      actions: (
        <div className="flex flex-wrap gap-2">
          <Link className="text-[#176b5b]" href={`${publicBase}/${offer.slug}`} target="_blank">
            Voir
          </Link>
          <button type="button" className="text-ink-700" disabled={busy} onClick={() => void toggle(offer, "published")}>
            {offer.published ? "Dépublier" : "Publier"}
          </button>
          <button type="button" className="text-ink-700" disabled={busy} onClick={() => void toggle(offer, "featured")}>
            {offer.featured ? "Retirer home" : "Featured"}
          </button>
        </div>
      ),
    },
  }));

  const inquiryRows = inquiries.map((row) => {
    const { firstName, lastName } = splitPersonName(row.fullName);
    return {
      id: row.id,
      cells: {
        last: lastName || "—",
        first: firstName || "—",
        phone: row.phone,
        offer: row.offer.title,
        pax: `A${row.adults}/E${row.children}/B${row.infants}`,
        depart: row.departure?.departAt.slice(0, 10) || "—",
        status: <StatusText value={row.status} />,
        actions: (
          <div className="flex flex-wrap gap-2">
            <button type="button" disabled={busy} onClick={() => void patchInquiry(row.id, "CONTACTED")}>
              Contacté
            </button>
            <button type="button" disabled={busy} onClick={() => void patchInquiry(row.id, "CLOSED")}>
              Clôturer
            </button>
            <button type="button" disabled={busy} onClick={() => void pdf("inquiry", row.id, "confirmation")}>
              PDF
            </button>
          </div>
        ),
      },
    };
  });

  const reservationRows = reservations.map((row) => {
    const { firstName, lastName } = splitPersonName(row.fullName);
    return {
      id: row.id,
      cells: {
        ref: row.reference,
        last: lastName || "—",
        first: firstName || "—",
        phone: row.phone,
        offer: row.offer.title,
        depart: row.departure.departAt.slice(0, 10),
        pax: `A${row.adults}/E${row.children}/B${row.infants}`,
        amount: row.amountLabel,
        status: <StatusText value={row.status} />,
        pay: row.payMode === "TRANSFER" ? "Virement" : row.payMode === "AGENCY" ? "Agence" : "—",
        actions: (
          <div className="flex flex-wrap gap-2">
            <button type="button" disabled={busy} onClick={() => void patchReservation(row.id, "PAID", "TRANSFER")}>
              Payé virement
            </button>
            <button type="button" disabled={busy} onClick={() => void patchReservation(row.id, "PAID", "AGENCY")}>
              Payé agence
            </button>
            <button type="button" disabled={busy} onClick={() => void patchReservation(row.id, "CONFIRMED")}>
              Confirmer
            </button>
            <button type="button" disabled={busy} onClick={() => void patchReservation(row.id, "CANCELLED")}>
              Annuler
            </button>
            <button type="button" disabled={busy} onClick={() => void pdf("reservation", row.id, "confirmation")}>
              Bon
            </button>
            <button type="button" disabled={busy} onClick={() => void pdf("reservation", row.id, "invoice")}>
              Facture
            </button>
          </div>
        ),
      },
    };
  });

  return (
    <div>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-3">
            <span className="office-ico office-ico-light text-white">
              <Icon size={15} />
            </span>
            <h1 className="text-[26px] font-bold text-ink-950">{label}</h1>
          </div>
          <p className="mt-2 max-w-3xl text-[14px] text-ink-500">
            Catalogue local hors connecteur. Prix DZD tout compris. Enfant {CHILD_AGE_LABEL} · Bébé {INFANT_AGE_LABEL}. Paiement
            virement / agence.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            className="inline-flex items-center gap-2 rounded-lg border border-ink-200 bg-white px-3 py-2 text-[13px]"
            onClick={() => void load()}
          >
            <RefreshCw size={14} /> Actualiser
          </button>
          <button
            type="button"
            className="inline-flex items-center gap-2 rounded-lg bg-ink-950 px-3 py-2 text-[13px] font-semibold text-white"
            onClick={() => setTab("create")}
          >
            <Plus size={14} /> Nouvelle offre
          </button>
          <Link
            href={publicBase}
            target="_blank"
            className="inline-flex items-center gap-2 rounded-lg border border-ink-200 bg-white px-3 py-2 text-[13px]"
          >
            Site public
          </Link>
        </div>
      </div>

      <div className="mt-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {kpis.map((kpi) => (
          <article key={kpi.label} className="office-kpi rounded-xl border border-ink-200 bg-white p-4">
            <p className="text-[12px] font-medium tracking-wide text-ink-400 uppercase">{kpi.label}</p>
            <p className="mt-2 text-[26px] font-semibold text-ink-950">{kpi.value}</p>
            <p className="mt-1 text-[12px] text-ink-500">{kpi.hint}</p>
          </article>
        ))}
      </div>

      {error ? <p className="mt-3 text-[14px] text-rose-700">{error}</p> : null}

      <div className="mt-5 flex flex-wrap gap-2">
        {(
          [
            ["offers", "Offres", Ticket],
            ["inquiries", "Devis", FileText],
            ["reservations", "Réservations", CheckCircle2],
            ["create", "Créer", Plus],
          ] as const
        ).map(([id, text, TabIcon]) => (
          <button
            key={id}
            type="button"
            disabled={busy}
            onClick={() => setTab(id)}
            className={`inline-flex items-center gap-2 rounded-lg px-3 py-2 text-[13px] font-semibold ${
              tab === id ? "bg-ink-900 text-white" : "border border-ink-200 bg-white text-ink-700"
            }`}
          >
            <TabIcon size={14} />
            {text}
          </button>
        ))}
      </div>

      {tab === "offers" ? (
        <OfficeTable
          caption={`Offres ${label}`}
          empty="Aucune offre. Créez-en une ou attendez le seed."
          columns={[
            { key: "title", label: "Offre" },
            { key: "transport", label: "Transport" },
            { key: "hotel", label: isOmra ? "Hôtel" : "Hébergement", wide: true },
            { key: "prices", label: "Tarifs DZD" },
            { key: "seats", label: "Places", wide: true },
            { key: "status", label: "Statut" },
            { key: "actions", label: "Actions" },
          ]}
          rows={offerRows}
        />
      ) : null}

      {tab === "inquiries" ? (
        <OfficeTable
          caption={`Devis ${label}`}
          empty="Aucun devis pour le moment."
          columns={[
            { key: "last", label: "Nom" },
            { key: "first", label: "Prénom" },
            { key: "phone", label: "Téléphone" },
            { key: "offer", label: "Offre" },
            { key: "pax", label: "Pax", wide: true },
            { key: "depart", label: "Départ", wide: true },
            { key: "status", label: "Statut" },
            { key: "actions", label: "Actions" },
          ]}
          rows={inquiryRows}
        />
      ) : null}

      {tab === "reservations" ? (
        <OfficeTable
          caption={`Réservations ${label}`}
          empty="Aucune réservation."
          columns={[
            { key: "ref", label: "Référence" },
            { key: "last", label: "Nom" },
            { key: "first", label: "Prénom" },
            { key: "phone", label: "Téléphone", wide: true },
            { key: "offer", label: "Offre" },
            { key: "depart", label: "Départ" },
            { key: "pax", label: "Pax", wide: true },
            { key: "amount", label: "Montant" },
            { key: "status", label: "Statut" },
            { key: "pay", label: "Paiement", wide: true },
            { key: "actions", label: "Actions" },
          ]}
          rows={reservationRows}
        />
      ) : null}

      {tab === "create" ? (
        <form
          className="mt-6 space-y-4"
          onSubmit={(event) => {
            event.preventDefault();
            void onCreate(new FormData(event.currentTarget));
          }}
        >
          <section className="rounded-xl border border-ink-200 bg-white p-5">
            <h2 className="text-[16px] font-semibold text-ink-950">1. Identité</h2>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className={labelCls}>Titre de l&apos;offre</label>
                <input name="title" required className={field} placeholder={isOmra ? "Omra Confort Makkah…" : "Sousse 7 jours…"} />
              </div>
              <div>
                <label className={labelCls}>Destination</label>
                <input name="destination" required className={field} />
              </div>
              <div>
                <label className={labelCls}>Pays</label>
                <input name="country" required className={field} />
              </div>
            </div>
          </section>

          <section className="rounded-xl border border-ink-200 bg-white p-5">
            <h2 className="text-[16px] font-semibold text-ink-950">2. Transport {isOmra ? "& hôtel" : ""}</h2>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <div>
                <label className={labelCls}>Transport</label>
                <select name="transport" className={field} defaultValue="FLIGHT">
                  <option value="FLIGHT">Vol</option>
                  <option value="BUS">Bus</option>
                </select>
              </div>
              <div>
                <label className={labelCls}>Compagnie / autocar</label>
                <input name="carrierName" className={field} placeholder="Air Algérie, Saudia…" />
              </div>
              {isOmra ? (
                <>
                  <div>
                    <label className={labelCls}>Nom de l&apos;hôtel</label>
                    <input name="hotelName" className={field} />
                  </div>
                  <div>
                    <label className={labelCls}>Distance Haram (mètres)</label>
                    <input name="hotelDistanceMeters" type="number" className={field} />
                  </div>
                  <div>
                    <label className={labelCls}>Villes</label>
                    <input name="omraCities" className={field} placeholder="MAKKAH / MADINAH / les deux" />
                  </div>
                  <div>
                    <label className={labelCls}>Type de chambre</label>
                    <input name="roomType" className={field} />
                  </div>
                </>
              ) : null}
            </div>
          </section>

          <section className="rounded-xl border border-ink-200 bg-white p-5">
            <h2 className="text-[16px] font-semibold text-ink-950">3. Tarifs DZD (transport inclus)</h2>
            <div className="mt-4 grid gap-3 sm:grid-cols-3">
              <div>
                <label className={labelCls}>Adulte</label>
                <input name="priceAdult" type="number" required className={field} />
              </div>
              <div>
                <label className={labelCls}>Enfant ({CHILD_AGE_LABEL})</label>
                <input name="priceChild" type="number" required className={field} />
              </div>
              <div>
                <label className={labelCls}>Bébé ({INFANT_AGE_LABEL})</label>
                <input name="priceInfant" type="number" required className={field} />
              </div>
            </div>
          </section>

          <section className="rounded-xl border border-ink-200 bg-white p-5">
            <h2 className="text-[16px] font-semibold text-ink-950">4. Contenu riche</h2>
            <div className="mt-4 grid gap-3">
              <div>
                <label className={labelCls}>Résumé</label>
                <textarea name="summary" required className={`${field} min-h-20`} />
              </div>
              <div>
                <label className={labelCls}>Description</label>
                <textarea name="description" required className={`${field} min-h-28`} />
              </div>
              <div>
                <label className={labelCls}>Programme jour par jour</label>
                <textarea name="itinerary" required className={`${field} min-h-28`} />
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className={labelCls}>Inclus</label>
                  <textarea name="included" required className={`${field} min-h-24`} />
                </div>
                <div>
                  <label className={labelCls}>Exclus</label>
                  <textarea name="excluded" required className={`${field} min-h-24`} />
                </div>
              </div>
              <div>
                <label className={labelCls}>Conditions</label>
                <textarea name="conditions" required className={`${field} min-h-24`} />
              </div>
              <div className="grid gap-3 sm:grid-cols-3">
                <div>
                  <label className={labelCls}>Repas</label>
                  <input name="meals" className={field} />
                </div>
                <div>
                  <label className={labelCls}>Guide</label>
                  <input name="guide" className={field} />
                </div>
                <div>
                  <label className={labelCls}>Hébergement</label>
                  <input name="lodgingNote" className={field} />
                </div>
              </div>
            </div>
          </section>

          <section className="rounded-xl border border-ink-200 bg-white p-5">
            <h2 className="flex items-center gap-2 text-[16px] font-semibold text-ink-950">
              <ImagePlus size={16} /> 5. Galerie (plusieurs images)
            </h2>
            <p className="mt-1 text-[13px] text-ink-500">La 1re image devient la couverture. Upload local ou URL de secours.</p>
            <div className="mt-4 flex flex-wrap items-center gap-3">
              <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-dashed border-ink-300 bg-ink-50 px-4 py-3 text-[13px] font-medium">
                <Upload size={15} />
                Ajouter des photos
                <input
                  type="file"
                  accept="image/*"
                  multiple
                  className="hidden"
                  onChange={(e) => void uploadFiles(e.target.files)}
                />
              </label>
              <input name="coverImage" className={`${field} max-w-md`} placeholder="URL image de secours" />
            </div>
            {uploads.length > 0 ? (
              <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
                {uploads.map((src) => (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img key={src} src={src} alt="" className="aspect-[4/3] rounded-lg object-cover" />
                ))}
              </div>
            ) : null}
          </section>

          <section className="rounded-xl border border-ink-200 bg-white p-5">
            <h2 className="text-[16px] font-semibold text-ink-950">6. Premier départ</h2>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <div>
                <label className={labelCls}>Départ</label>
                <input name="departAt" type="datetime-local" required className={field} />
              </div>
              <div>
                <label className={labelCls}>Retour</label>
                <input name="returnAt" type="datetime-local" className={field} />
              </div>
              <div>
                <label className={labelCls}>Places</label>
                <input name="seatsTotal" type="number" defaultValue={30} className={field} />
              </div>
              <div>
                <label className={labelCls}>Label</label>
                <input name="depLabel" className={field} placeholder="Groupe A" />
              </div>
            </div>
            <div className="mt-4 flex flex-wrap gap-4">
              <label className="inline-flex items-center gap-2 text-[14px]">
                <input name="published" type="checkbox" defaultChecked /> Publier
              </label>
              <label className="inline-flex items-center gap-2 text-[14px]">
                <input name="featured" type="checkbox" /> Featured home
              </label>
            </div>
          </section>

          <button
            disabled={busy}
            type="submit"
            className="inline-flex items-center gap-2 rounded-lg bg-ink-950 px-5 py-3 text-[14px] font-semibold text-white"
          >
            <CheckCircle2 size={16} /> Enregistrer l&apos;offre
          </button>
        </form>
      ) : null}
    </div>
  );
}

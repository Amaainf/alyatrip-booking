import Link from "next/link";
import { BedDouble, MapPinned, MoonStar, Plane, RotateCcw, Users } from "lucide-react";
import { countBuckets, dayCounts, inPeriod, moneyLabel, moneyLines, paymentBucket, periodRange } from "@/lib/booking/dashboard";
import { loadFinance } from "@/lib/booking/finance";
import { loadClients, loadFlights, loadStays, type FlightRow, type StayRow } from "@/lib/booking/office";
import { explainOfficeError } from "@/lib/booking/office-errors";
import { listOpsEvents } from "@/lib/booking/record";
import { listInquiries, listOffers, listReservations } from "@/lib/travel/store";
import { seedTravelCatalogue } from "@/lib/travel/catalog-seed";
import { ensureMariaDbSchema } from "@/lib/db/ensure-mariadb";

export const dynamic = "force-dynamic";

function Stat({
  label,
  value,
  source,
  href,
  icon,
}: {
  label: string;
  value: string;
  source: string;
  href?: string;
  icon?: React.ReactNode;
}) {
  const body = (
    <>
      <div className="flex items-start justify-between gap-3">
        <p className="text-[12px] font-medium uppercase tracking-wide text-ink-400">{label}</p>
        {icon ? <span className="office-ico office-ico-light">{icon}</span> : null}
      </div>
      <p className="mt-2 text-[26px] font-semibold leading-none text-ink-950">{value}</p>
      <p className="mt-2 text-[12px] text-ink-500">{source}</p>
    </>
  );
  return href ? (
    <Link href={href} className="office-kpi block rounded-xl border border-ink-200 bg-white p-4">{body}</Link>
  ) : (
    <article className="office-kpi rounded-xl border border-ink-200 bg-white p-4">{body}</article>
  );
}

function Bars({ rows }: { rows: { label: string; count: number }[] }) {
  const max = Math.max(1, ...rows.map((row) => row.count));
  if (rows.every((row) => row.count === 0)) return <p className="mt-3 text-[14px] text-ink-500">Aucune valeur à répartir.</p>;
  return (
    <ul className="mt-3 space-y-2">
      {rows.map((row) => (
        <li key={row.label}>
          <div className="flex justify-between text-[13px]">
            <span>{row.label}</span>
            <span>{row.count}</span>
          </div>
          <div className="mt-1 h-2 rounded bg-ink-100">
            <div className="office-bar h-2 rounded" style={{ width: `${(row.count / max) * 100}%` }} />
          </div>
        </li>
      ))}
    </ul>
  );
}

function moneyText(lines: { currency: string; total: string; count: number }[]) {
  if (lines.length === 0) return "Aucun montant chiffré";
  return lines.map((line) => `${moneyLabel(line.total)} ${line.currency}`).join(" · ");
}

async function loadRows() {
  const stays = await loadStays().then(
    (rows) => ({ ok: true as const, rows }),
    (err: unknown) => ({ ok: false as const, error: err instanceof Error ? explainOfficeError(err.message) : "Séjours indisponibles." }),
  );
  const flights = await loadFlights().then(
    (rows) => ({ ok: true as const, rows }),
    (err: unknown) => ({ ok: false as const, error: err instanceof Error ? explainOfficeError(err.message) : "Vols indisponibles." }),
  );
  return { stays, flights };
}

function one(value: string | string[] | undefined) {
  return (Array.isArray(value) ? value[0] : value) ?? "";
}

const PERIODS = [
  ["all", "Tout"],
  ["today", "Aujourd'hui"],
  ["7d", "7 jours"],
  ["30d", "30 jours"],
  ["month", "Mois"],
  ["year", "Année"],
] as const;

export default async function OfficeHome({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const query = await searchParams;
  const period = one(query.period) || "all";
  const range = periodRange(period, one(query.from), one(query.to));
  const [{ stays, flights }, finance, events, travel] = await Promise.all([
    loadRows(),
    loadFinance(),
    listOpsEvents().catch(() => []),
    (async () => {
      await ensureMariaDbSchema().catch(() => undefined);
      await seedTravelCatalogue().catch(() => undefined);
      const [offers, inquiries, reservations] = await Promise.all([
        listOffers({}).catch(() => []),
        listInquiries().catch(() => []),
        listReservations().catch(() => []),
      ]);
      return { offers, inquiries, reservations };
    })(),
  ]);
  const organizedOffers = travel.offers.filter((o) => o.service === "ORGANIZED");
  const omraOffers = travel.offers.filter((o) => o.service === "OMRA");
  const travelPending = travel.reservations.filter((r) => r.status === "PENDING").length;
  const travelPaid = travel.reservations.filter((r) => r.status === "PAID").length;
  const travelNewDevis = travel.inquiries.filter((r) => r.status === "NEW").length;
  const stayAll: StayRow[] = stays.ok ? stays.rows : [];
  const flightAll: FlightRow[] = flights.ok ? flights.rows : [];
  const stayRows = stayAll.filter((row) => inPeriod(row.created, range));
  const flightRows = flightAll.filter((row) => inPeriod(row.created, range));
  const undatedStays = range ? stayAll.filter((row) => !/^\d{4}-\d{2}-\d{2}$/.test(row.created)).length : 0;
  const undatedFlights = range ? flightAll.filter((row) => !/^\d{4}-\d{2}-\d{2}$/.test(row.created)).length : 0;
  const clients = stays.ok || flights.ok ? await loadClients(stayRows, flightRows) : [];
  const stayStatus = countBuckets(stayRows.map((row) => row.status));
  const flightStatus = countBuckets(flightRows.map((row) => row.status));
  const supplierPayments = [...stayRows, ...flightRows].map((row) => paymentBucket(row.payment));
  const paidSupplier = supplierPayments.filter((item) => item === "paid").length;
  const pendingSupplier = supplierPayments.filter((item) => item === "pending").length;
  const unknownSupplier = supplierPayments.filter((item) => item === "unknown").length;
  const days = dayCounts(stayRows.map((row) => row.created));
  const localPaid = finance.ok ? finance.rows.filter((row) => row.status === "SUCCEEDED").length : null;
  const localPending = finance.ok ? finance.rows.filter((row) => row.status === "CREATED" || row.status === "REQUIRES_ACTION").length : null;
  const refunds = finance.ok
    ? moneyLines(
        finance.rows
          .filter((row) => row.refundAmount != null)
          .map((row) => ({ amount: row.refundAmount, currency: row.refundCurrency })),
      )
    : [];

  return (
    <div>
      <h1 className="text-[26px] font-bold text-ink-950">Tableau de bord</h1>
      <p className="mt-2 max-w-3xl text-[14px] text-ink-500">
        Les compteurs viennent des listes fournisseur et de la base locale. Une source en erreur reste marquée indisponible.
        La période filtre la date de création. Un vol sans cette date est exclu du filtre et compté à part. Les devises ne sont pas additionnées.
      </p>
      <nav className="mt-4 flex flex-wrap gap-2 text-[13px]">
        {PERIODS.map(([key, label]) => (
          <Link key={key} href={key === "all" ? "/booking/office" : `/booking/office?period=${key}`} className={period === key ? "rounded-lg bg-ink-950 px-3 py-1 text-white" : "rounded-lg border border-ink-200 bg-white px-3 py-1"}>
            {label}
          </Link>
        ))}
      </nav>
      <form action="/booking/office" className="mt-2 flex flex-wrap gap-2">
        <input type="hidden" name="period" value="custom" />
        <input className="rounded-lg border border-ink-200 bg-white px-3 py-2 text-[14px]" type="date" name="from" aria-label="Du" />
        <input className="rounded-lg border border-ink-200 bg-white px-3 py-2 text-[14px]" type="date" name="to" aria-label="Au" />
        <button className="rounded-lg border border-ink-200 bg-white px-3 py-2 text-[14px]" type="submit">Période</button>
      </form>
      {range ? <p className="mt-2 text-[13px] text-ink-500">{range.from} → {range.to}. Séjours sans date : {undatedStays}. Vols sans date : {undatedFlights}.</p> : null}
      <div className="mt-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Stat label="Séjours" href="/booking/office/stays" icon={<BedDouble size={15} />} value={stays.ok ? String(stayRows.length) : "Données indisponibles"} source={stays.ok ? "GET /bookings/" : stays.error} />
        <Stat label="Vols" href="/booking/office/flights" icon={<Plane size={15} />} value={flights.ok ? String(flightRows.length) : "Données indisponibles"} source={flights.ok ? "GET /flights/bookings" : flights.error} />
        <Stat label="Clients" href="/booking/office/clients" icon={<Users size={15} />} value={stays.ok || flights.ok ? String(clients.length) : "Données indisponibles"} source="Regroupement par e-mail des listes chargées" />
        <Stat
          label="Remboursements"
          value={
            stays.ok || flights.ok
              ? `${[...stayRows, ...flightRows].filter((row) => /refund/i.test(row.payment) || /refund/i.test(row.status)).length} dossiers`
              : "Données indisponibles"
          }
          source={
            finance.ok
              ? `Statut fournisseur. Montants locaux : ${refunds.length ? moneyText(refunds) : "aucun Payment.refundAmount"}.`
              : finance.error
          }
          href="/booking/office/refunds"
          icon={<RotateCcw size={15} />}
        />
      </div>
      <div className="mt-3 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Stat label="Séjours confirmés" value={stays.ok ? String(stayStatus.confirmed) : "Données indisponibles"} source="Statut fournisseur confirmé" />
        <Stat label="Séjours en attente" value={stays.ok ? String(stayStatus.pending) : "Données indisponibles"} source="Statut fournisseur en attente" />
        <Stat label="Séjours annulés" value={stays.ok ? String(stayStatus.cancelled) : "Données indisponibles"} source="Statut fournisseur annulé" />
        <Stat label="Vols confirmés" value={flights.ok ? String(flightStatus.confirmed) : "Données indisponibles"} source="Statut dossier vol" />
      </div>
      <div className="mt-3 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Stat
          label="Voyages organisés"
          href="/booking/office/packages"
          icon={<MapPinned size={15} />}
          value={String(organizedOffers.length)}
          source={`${organizedOffers.filter((o) => o.published).length} publiées · catalogue local`}
        />
        <Stat
          label="Omra"
          href="/booking/office/omra"
          icon={<MoonStar size={15} />}
          value={String(omraOffers.length)}
          source={`${omraOffers.filter((o) => o.published).length} publiées · hors connecteur`}
        />
        <Stat
          label="Devis voyage/Omra"
          href="/booking/office/packages"
          value={String(travel.inquiries.length)}
          source={`${travelNewDevis} nouveaux`}
        />
        <Stat
          label="Résas voyage/Omra"
          href="/booking/office/packages"
          value={String(travel.reservations.length)}
          source={`${travelPending} en attente · ${travelPaid} payées`}
        />
      </div>
      <div className="mt-3 grid gap-3 lg:grid-cols-2">
        <article className="rounded-xl border border-ink-200 bg-white p-4">
          <h2 className="text-[16px] font-semibold">Chiffre d&apos;affaires hôtelier</h2>
          <p className="mt-2 text-[18px] font-semibold">{stays.ok ? moneyText(moneyLines(stayRows)) : "Données indisponibles"}</p>
          <p className="mt-1 text-[12px] text-ink-500">Somme par devise des montants renvoyés. Pas de conversion.</p>
        </article>
        <article className="rounded-xl border border-ink-200 bg-white p-4">
          <h2 className="text-[16px] font-semibold">Chiffre d&apos;affaires aérien</h2>
          <p className="mt-2 text-[18px] font-semibold">{flights.ok ? moneyText(moneyLines(flightRows)) : "Données indisponibles"}</p>
          <p className="mt-1 text-[12px] text-ink-500">Somme par devise des montants renvoyés. Pas de conversion.</p>
        </article>
      </div>
      <div className="mt-3 grid gap-3 lg:grid-cols-3">
        <article className="rounded-xl border border-ink-200 bg-white p-4">
          <h2 className="text-[16px] font-semibold">Paiements</h2>
          <p className="mt-2 text-[14px] text-ink-700">
            Fournisseur : {stays.ok || flights.ok ? `${paidSupplier} réussis, ${pendingSupplier} en attente, ${unknownSupplier} sans statut exploitable` : "Données indisponibles"}
          </p>
          <p className="mt-1 text-[14px] text-ink-700">
            Base locale : {localPaid == null ? "Données indisponibles" : `${localPaid} réussis, ${localPending} en attente`}
          </p>
          <p className="mt-1 text-[12px] text-ink-500">Le statut texte fournisseur et Payment.status ne sont pas fusionnés.</p>
          <Link href="/booking/office/payments" className="mt-2 inline-block text-[13px] font-medium">Ouvrir les paiements</Link>
        </article>
        <article className="rounded-xl border border-ink-200 bg-white p-4">
          <h2 className="text-[16px] font-semibold">Répartition hôtels / vols</h2>
          <Bars
            rows={[
              { label: "Séjours", count: stays.ok ? stayRows.length : 0 },
              { label: "Vols", count: flights.ok ? flightRows.length : 0 },
            ]}
          />
        </article>
        <article className="rounded-xl border border-ink-200 bg-white p-4">
          <h2 className="text-[16px] font-semibold">Statuts séjours</h2>
          {stays.ok ? (
            <Bars
              rows={[
                { label: "Confirmés", count: stayStatus.confirmed },
                { label: "En attente", count: stayStatus.pending },
                { label: "Annulés", count: stayStatus.cancelled },
                { label: "Autre", count: stayStatus.other },
              ]}
            />
          ) : (
            <p className="mt-3 text-[14px] text-ink-500">Données indisponibles</p>
          )}
        </article>
      </div>
      <article className="mt-3 rounded-xl border border-ink-200 bg-white p-4">
          <h2 className="text-[16px] font-semibold">Créations de séjours</h2>
        {stayRows.length === 0 ? (
          <p className="mt-2 text-[14px] text-ink-500">Aucune création dans cette période.</p>
        ) : days.length === 0 ? (
          <p className="mt-2 text-[14px] text-ink-500">Données indisponibles : le fournisseur n&apos;a pas renvoyé de date de création sur les séjours. Les dates de départ ne sont pas utilisées à la place.</p>
        ) : (
          <Bars rows={days.map((day) => ({ label: day.day, count: day.count }))} />
        )}
      </article>
      <section className="mt-6">
        <h2 className="text-[16px] font-semibold">Activité récente</h2>
        <p className="mt-1 text-[12px] text-ink-500">Source : journal fichier storage/ops. Maximum 8 lignes.</p>
        {events.length === 0 ? (
          <p className="mt-2 text-[14px] text-ink-500">Aucune opération locale enregistrée.</p>
        ) : (
          <ul className="mt-2 overflow-hidden rounded-xl border border-ink-200 bg-white">
            {events.slice(0, 8).map((event) => (
              <li key={`${event.at}-${event.clientReference}-${event.step}`} className="border-b border-ink-50 px-4 py-2 text-[13px]">
                <span className="font-medium">{event.step}</span>
                <span className="text-ink-500"> · {event.at.slice(0, 16).replace("T", " ")}</span>
                <p data-pii>{event.message}</p>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

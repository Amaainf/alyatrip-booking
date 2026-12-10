import Link from "next/link";
import { notFound } from "next/navigation";
import { loadFlights, loadStays, type FlightRow, type StayRow } from "@/lib/booking/office";
import { explainOfficeError } from "@/lib/booking/office-errors";
import { clientMatches } from "@/lib/booking/step1";
import { listOpsEvents } from "@/lib/booking/record";

export const dynamic = "force-dynamic";

function lines(title: string, rows: { href: string; label: string; meta: string }[]) {
  return (
    <section className="mt-6">
      <h2 className="text-[16px] font-semibold text-ink-950">{title}</h2>
      {rows.length === 0 ? (
        <p className="mt-2 text-[14px] text-ink-500">Aucune donnée.</p>
      ) : (
        <ul className="mt-2 overflow-hidden rounded-xl border border-ink-200 bg-white">
          {rows.map((row) => (
            <li key={row.href} className="border-b border-ink-50 px-4 py-2 text-[14px]">
              <Link href={row.href} className="font-medium text-ink-950">{row.label}</Link>
              <span className="text-ink-500"> · {row.meta}</span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

export default async function OfficeClient({
  params,
}: {
  params: Promise<{ key: string }>;
}) {
  const key = decodeURIComponent((await params).key).trim();
  if (!key || key.length > 160) notFound();
  let stays: StayRow[] = [];
  let flights: FlightRow[] = [];
  let failed = "";
  try {
    [stays, flights] = await Promise.all([loadStays(), loadFlights()]);
  } catch (err) {
    failed = explainOfficeError(err instanceof Error ? err.message : "Les réservations n'ont pas pu être chargées.");
  }
  const stayRows = stays.filter((row) => clientMatches(row, key));
  const flightRows = flights.filter((row) => clientMatches({ email: row.email, guest: row.guest }, key));
  if (!failed && stayRows.length === 0 && flightRows.length === 0) notFound();

  const events = await listOpsEvents().catch(() => []);
  const refs = new Set(stayRows.flatMap((row) => [row.reference, row.id]).filter(Boolean));
  const history = events.filter((event) => refs.has(event.clientReference));
  const name = stayRows[0]?.guest || flightRows[0]?.guest || key;
  const email = stayRows.find((row) => row.email)?.email || flightRows.find((row) => row.email)?.email || "";
  const phone = stayRows.find((row) => row.phone)?.phone || "";

  return (
    <div>
      <Link href="/booking/office/clients" className="text-[13px] text-ink-500">Clients</Link>
      <h1 className="mt-2 text-[26px] font-bold text-ink-950">{name}</h1>
      <dl className="mt-4 rounded-xl border border-ink-200 bg-white">
        <div className="flex justify-between gap-4 border-b border-ink-50 px-4 py-2 text-[14px]">
          <dt className="text-ink-500">E-mail</dt>
          <dd data-pii>{email || "—"}</dd>
        </div>
        <div className="flex justify-between gap-4 border-b border-ink-50 px-4 py-2 text-[14px]">
          <dt className="text-ink-500">Téléphone</dt>
          <dd data-pii>{phone || "non renvoyé"}</dd>
        </div>
        <div className="flex justify-between gap-4 border-b border-ink-50 px-4 py-2 text-[14px]">
          <dt className="text-ink-500">Séjours</dt>
          <dd>{stayRows.length}</dd>
        </div>
        <div className="flex justify-between gap-4 px-4 py-2 text-[14px]">
          <dt className="text-ink-500">Vols</dt>
          <dd>{flightRows.length}</dd>
        </div>
      </dl>
      {failed ? <p className="mt-3 text-[14px] text-rose-700">{failed}</p> : null}
      {lines(
        "Séjours",
        stayRows.map((row) => ({
          href: `/booking/office/stays/${encodeURIComponent(row.id)}`,
          label: row.hotel || row.id,
          meta: `${row.checkin} · ${row.status || "—"} · ${row.price || "—"}`,
        })),
      )}
      {lines(
        "Vols",
        flightRows.map((row) => ({
          href: `/booking/office/flights/${encodeURIComponent(row.id)}`,
          label: row.route || row.id,
          meta: `${row.when} · ${row.status || "—"} · ${row.price || "—"}`,
        })),
      )}
      <section className="mt-6">
        <h2 className="text-[16px] font-semibold text-ink-950">Historique local</h2>
        {history.length === 0 ? (
          <p className="mt-2 text-[14px] text-ink-500">Aucun événement local pour ces réservations.</p>
        ) : (
          <ul className="mt-2 overflow-hidden rounded-xl border border-ink-200 bg-white">
            {history.slice(0, 20).map((event) => (
              <li key={`${event.at}-${event.step}`} className="border-b border-ink-50 px-4 py-2 text-[13px]">
                <span className="font-medium">{event.step}</span>
                <span className="text-ink-500"> · {event.at} · {event.clientReference}</span>
                <p>{event.message}</p>
              </li>
            ))}
          </ul>
        )}
      </section>
      <section className="mt-6">
        <h2 className="text-[16px] font-semibold text-ink-950">Bons et fidélité</h2>
        <p className="mt-2 text-[14px] text-ink-500">
          Cette fiche est regroupée par e-mail. Aucun identifiant voucher ni identifiant fidélité n&apos;est renvoyé avec les réservations, donc aucun point ni bon n&apos;est affiché.
        </p>
      </section>
    </div>
  );
}

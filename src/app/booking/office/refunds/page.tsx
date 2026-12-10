import Link from "next/link";
import { OfficeTable, StatusText } from "@/components/booking/office/OfficeTable";
import { loadFinance } from "@/lib/booking/finance";
import { refundView } from "@/lib/booking/money-state";
import { loadFlights, loadStays } from "@/lib/booking/office";
import { explainOfficeError } from "@/lib/booking/office-errors";

export const dynamic = "force-dynamic";

function one(value: string | string[] | undefined) {
  return (Array.isArray(value) ? value[0] : value) ?? "";
}

export default async function RefundsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const q = one((await searchParams).q).trim().toLowerCase();
  const [stays, flights, finance] = await Promise.all([
    loadStays().then(
      (rows) => ({ ok: true as const, rows }),
      (err: unknown) => ({ ok: false as const, error: explainOfficeError(err instanceof Error ? err.message : "Séjours indisponibles.") }),
    ),
    loadFlights().then(
      (rows) => ({ ok: true as const, rows }),
      (err: unknown) => ({ ok: false as const, error: explainOfficeError(err instanceof Error ? err.message : "Vols indisponibles.") }),
    ),
    loadFinance(),
  ]);
  const supplier = [
    ...(stays.ok ? stays.rows : []).map((row) => ({ ...row, product: "Séjour" as const, href: `/booking/office/stays/${encodeURIComponent(row.id)}` })),
    ...(flights.ok ? flights.rows : []).map((row) => ({ ...row, product: "Vol" as const, href: `/booking/office/flights/${encodeURIComponent(row.id)}`, hotel: row.route })),
  ]
    .map((row) => ({
      ...row,
      view: refundView({ status: row.status, payment: row.payment, refundAmount: null }),
    }))
    .filter((row) => row.view.state !== "none")
    .filter((row) => !q || `${row.id} ${row.guest} ${row.reference} ${row.product}`.toLowerCase().includes(q));
  const local = finance.ok ? finance.rows.filter((row) => row.refundAmount != null) : [];

  return (
    <div>
      <h1 className="text-[26px] font-bold">Remboursements</h1>
      <p className="mt-2 max-w-3xl text-[14px] text-ink-500">
        Un statut fournisseur « remboursé » est une indication, pas un virement constaté. Aucun remboursement n&apos;est lancé depuis cet écran.
      </p>
      <form action="/booking/office/refunds" className="mt-4 flex gap-2">
        <input className="min-w-0 flex-1 rounded-lg border border-ink-200 bg-white px-3 py-2 text-[14px]" name="q" defaultValue={q} placeholder="Réservation ou client" aria-label="Recherche" />
        <button className="rounded-lg bg-ink-950 px-4 py-2 text-[14px] text-white" type="submit">Chercher</button>
      </form>
      {!stays.ok ? <p className="mt-3 text-[14px] text-rose-700">{stays.error}</p> : null}
      {!flights.ok ? <p className="mt-3 text-[14px] text-rose-700">{flights.error}</p> : null}
      <OfficeTable
        caption="Remboursements"
        empty="Aucun dossier fournisseur avec un statut de remboursement ou d'annulation."
        columns={[
          { key: "id", label: "Refund ID" },
          { key: "client", label: "Client" },
          { key: "booking", label: "Réservation" },
          { key: "pay", label: "Payment ID" },
          { key: "asked", label: "Montant demandé", wide: true },
          { key: "confirmed", label: "Montant confirmé", wide: true },
          { key: "status", label: "Statut" },
          { key: "open", label: "Actions" },
        ]}
        rows={supplier.map((row) => ({
          id: `${row.product}-${row.id}`,
          cells: {
            id: "Non disponible",
            client: <span data-pii>{row.guest || "Non disponible"}</span>,
            booking: row.id,
            pay: "Non disponible",
            asked: "Non disponible",
            confirmed: "Non disponible",
            status: <StatusText value={row.view.label} />,
            open: <Link href={row.href}>Dossier</Link>,
          },
        }))}
      />
      <h2 className="mt-6 text-[16px] font-semibold">Montants locaux</h2>
      {!finance.ok ? <p className="mt-2 text-[14px] text-rose-700">{finance.error}</p> : null}
      {finance.ok && local.length === 0 ? <p className="mt-2 text-[14px] text-ink-500">Aucun Payment.refundAmount.</p> : null}
      <ul className="mt-2 overflow-hidden rounded-xl border border-ink-200 bg-white">
        {local.map((row) => (
          <li key={row.id} className="border-b border-ink-50 px-4 py-3 text-[14px]">
            {row.refundAmount} {row.refundCurrency || "devise absente"} · {row.status} · {row.reference || row.supplierId || "référence absente"}
          </li>
        ))}
      </ul>
    </div>
  );
}

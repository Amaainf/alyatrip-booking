import Link from "next/link";
import { OfficeTable, StatusText } from "@/components/booking/office/OfficeTable";
import { moneyLabel, moneyLines } from "@/lib/booking/dashboard";
import { loadFinance } from "@/lib/booking/finance";
import { reconcile } from "@/lib/booking/money-state";
import { loadFlights, loadStays } from "@/lib/booking/office";
import { explainOfficeError } from "@/lib/booking/office-errors";

export const dynamic = "force-dynamic";

function one(value: string | string[] | undefined) {
  return (Array.isArray(value) ? value[0] : value) ?? "";
}

export default async function PaymentsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const q = one((await searchParams).q).trim().toLowerCase();
  const status = one((await searchParams).status).trim().toLowerCase();
  const [finance, stays, flights] = await Promise.all([
    loadFinance(),
    loadStays().then(
      (rows) => ({ ok: true as const, rows }),
      (err: unknown) => ({ ok: false as const, error: explainOfficeError(err instanceof Error ? err.message : "Séjours indisponibles.") }),
    ),
    loadFlights().then(
      (rows) => ({ ok: true as const, rows }),
      (err: unknown) => ({ ok: false as const, error: explainOfficeError(err instanceof Error ? err.message : "Vols indisponibles.") }),
    ),
  ]);
  const rows = finance.ok
    ? finance.rows.filter((row) => {
        if (status && !row.status.toLowerCase().includes(status)) return false;
        if (!q) return true;
        return `${row.reference} ${row.bookingId} ${row.label} ${row.product}`.toLowerCase().includes(q);
      })
    : [];
  const refunds = finance.ok
    ? moneyLines(rows.filter((row) => row.refundAmount != null).map((row) => ({ amount: row.refundAmount, currency: row.refundCurrency })))
    : [];

  return (
    <div>
      <h1 className="text-[26px] font-bold">Paiements</h1>
      <p className="mt-2 max-w-3xl text-[14px] text-ink-500">
        Source : table Payment, 100 dernières lignes. Les secrets Stripe et les PaymentIntent ne sont pas affichés. Aucun encaissement n&apos;est lancé depuis cet écran.
      </p>
      <form action="/booking/office/payments" className="mt-4 flex flex-wrap gap-2">
        <input className="rounded-lg border border-ink-200 bg-white px-3 py-2 text-[14px]" name="q" defaultValue={q} placeholder="Référence ou dossier" aria-label="Recherche" />
        <input className="rounded-lg border border-ink-200 bg-white px-3 py-2 text-[14px]" name="status" defaultValue={status} placeholder="Statut" aria-label="Statut" />
        <button className="rounded-lg bg-ink-950 px-4 py-2 text-[14px] text-white" type="submit">Filtrer</button>
      </form>
      {!finance.ok ? <p className="mt-3 text-[14px] text-rose-700">{finance.error}</p> : null}
      {finance.ok ? (
        <p className="mt-3 text-[14px] text-ink-700">
          Remboursements affichés : {refunds.length ? refunds.map((line) => `${moneyLabel(line.total)} ${line.currency}`).join(" · ") : "0"}
        </p>
      ) : null}
      <ul className="mt-4 overflow-hidden rounded-xl border border-ink-200 bg-white">
        {rows.map((row) => (
          <li key={row.id} className="border-b border-ink-50 px-4 py-3 text-[14px]">
            <p className="font-medium">{row.status} · {row.amount ?? "montant absent"} {row.currency || "devise absente"}</p>
            <p className="text-ink-500">
              {row.createdAt} · {row.method} · {row.reference || "référence absente"} · {row.product || "produit non lié"} {row.label}
            </p>
            {row.supplierId && (row.product === "HOTEL" || row.product === "FLIGHT") ? (
              <Link href={row.product === "FLIGHT" ? `/booking/office/flights/${encodeURIComponent(row.supplierId)}` : `/booking/office/stays/${encodeURIComponent(row.supplierId)}`} className="text-[13px]">
                Dossier fournisseur
              </Link>
            ) : (
              <p className="text-[13px] text-ink-500">{row.bookingId ? "Réservation locale sans id fournisseur." : "Aucune réservation liée."}</p>
            )}
            {row.refundAmount != null ? <p>Remboursement {row.refundAmount} {row.refundCurrency || "devise absente"}</p> : null}
          </li>
        ))}
      </ul>
      {finance.ok && rows.length === 0 ? <p className="mt-3 text-[14px] text-ink-500">Aucun paiement local pour ce filtre.</p> : null}
      <h2 className="mt-6 text-[16px] font-semibold">Rapprochement</h2>
      <p className="mt-1 max-w-3xl text-[13px] text-ink-500">
        Le statut fournisseur n&apos;est pas converti en paiement réussi s&apos;il est vide ou inconnu. Une réservation confirmée ne prouve pas le paiement. La table locale vide laisse chaque dossier « paiement local absent ».
      </p>
      {!stays.ok ? <p className="mt-2 text-[14px] text-rose-700">{stays.error}</p> : null}
      {!flights.ok ? <p className="mt-2 text-[14px] text-rose-700">{flights.error}</p> : null}
      {stays.ok && flights.ok ? (
        <OfficeTable
          caption="Rapprochement des paiements"
          empty="Aucun dossier pour ce filtre."
          columns={[
            { key: "client", label: "Client" },
            { key: "ref", label: "Référence", wide: true },
            { key: "supplier", label: "Booking ID" },
            { key: "amount", label: "Montant" },
            { key: "currency", label: "Devise", wide: true },
            { key: "pay", label: "Statut fournisseur" },
            { key: "local", label: "Statut local" },
            { key: "gap", label: "Rapprochement" },
            { key: "open", label: "Actions" },
          ]}
          rows={reconcile(
            [
              ...stays.rows.map((row) => ({ id: row.id, product: "stay" as const, guest: row.guest, email: row.email, reference: row.reference, amount: row.amount, currency: row.currency, payment: row.payment, status: row.status })),
              ...flights.rows.map((row) => ({ id: row.id, product: "flight" as const, guest: row.guest, email: row.email, reference: row.reference, amount: row.amount, currency: row.currency, payment: row.payment, status: row.status })),
            ],
            finance.ok ? finance.rows.map((row) => ({ supplierId: row.supplierId, status: row.status, amount: row.amount, currency: row.currency })) : [],
          )
            .filter((row) => !q || `${row.id} ${row.guest} ${row.reference}`.toLowerCase().includes(q))
            .filter((row) => !status || row.supplierStatus.includes(status) || row.localStatus.includes(status))
            .slice(0, 80)
            .map((row) => ({
              id: `${row.product}-${row.id}`,
              cells: {
                client: <span data-pii>{row.guest || "Non disponible"}</span>,
                ref: row.reference || "Non disponible",
                supplier: row.id,
                amount: row.amount,
                currency: row.currency,
                pay: <StatusText value={row.supplierStatus} />,
                local: <StatusText value={row.localStatus} />,
                gap: row.gap || "Pas d'écart détecté",
                open: <Link href={row.product === "flight" ? `/booking/office/flights/${encodeURIComponent(row.id)}` : `/booking/office/stays/${encodeURIComponent(row.id)}`}>Dossier</Link>,
              },
            }))}
        />
      ) : null}
    </div>
  );
}

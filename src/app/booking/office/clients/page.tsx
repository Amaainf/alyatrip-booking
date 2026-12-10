import Link from "next/link";
import { OfficeTable } from "@/components/booking/office/OfficeTable";
import { moneyLines } from "@/lib/booking/dashboard";
import { loadClients, loadFlights, loadStays } from "@/lib/booking/office";
import { explainOfficeError } from "@/lib/booking/office-errors";

export const dynamic = "force-dynamic";

function one(value: string | string[] | undefined) {
  return (Array.isArray(value) ? value[0] : value) ?? "";
}

export default async function OfficeClients({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const q = one((await searchParams).q).trim().toLowerCase();
  const [staysResult, flightsResult] = await Promise.all([
    loadStays().then(
      (rows) => ({ rows, error: "" }),
      (err: unknown) => ({ rows: [], error: explainOfficeError(err instanceof Error ? err.message : "Séjours indisponibles.") }),
    ),
    loadFlights().then(
      (rows) => ({ rows, error: "" }),
      (err: unknown) => ({ rows: [], error: explainOfficeError(err instanceof Error ? err.message : "Vols indisponibles.") }),
    ),
  ]);
  const stays = staysResult.rows;
  const flights = flightsResult.rows;
  const failed = staysResult.error || flightsResult.error;
  const clients = (await loadClients(stays, flights)).filter((client) => {
    if (!q) return true;
    return `${client.name} ${client.email} ${client.phone}`.toLowerCase().includes(q);
  });

  return (
    <div>
      <h1 className="text-[26px] font-bold text-ink-950">Clients</h1>
      <p className="mt-2 text-[14px] text-ink-500">{failed ? "Liste incomplète" : `${clients.length} clients, regroupés par e-mail. Pas de doublon créé.`}</p>
      <form action="/booking/office/clients" className="mt-4 flex gap-2">
        <input className="min-w-0 flex-1 rounded-lg border border-ink-200 bg-white px-3 py-2 text-[14px]" name="q" defaultValue={q} placeholder="Nom, e-mail, téléphone" aria-label="Recherche" />
        <button className="rounded-lg bg-ink-950 px-4 py-2 text-[14px] text-white" type="submit">Chercher</button>
      </form>
      {failed ? <p className="mt-3 text-[14px] text-rose-700">{failed}</p> : null}
      <OfficeTable
        caption="Clients"
        empty="Aucun client pour cette recherche."
        columns={[
          { key: "id", label: "Client ID" },
          { key: "name", label: "Nom" },
          { key: "email", label: "E-mail" },
          { key: "phone", label: "Téléphone", wide: true },
          { key: "count", label: "Réservations" },
          { key: "last", label: "Dernier voyage", wide: true },
          { key: "money", label: "Montants", wide: true },
          { key: "open", label: "Actions" },
        ]}
        rows={clients.map((client) => {
          const key = client.email.toLowerCase();
          const totals = moneyLines(
            [...stays, ...flights]
              .filter((row) => row.email.toLowerCase() === key)
              .map((row) => ({ amount: row.amount, currency: row.currency })),
          );
          return {
            id: client.email || client.name,
            cells: {
              id: "Non disponible",
              name: <span data-pii>{client.name || "Non disponible"}</span>,
              email: <span data-pii>{client.email || "Non disponible"}</span>,
              phone: <span data-pii>{client.phone || "Non disponible"}</span>,
              count: `${client.stays + client.flights}`,
              last: client.last || "Non disponible",
              money: totals.length === 0 ? "Non disponible" : totals.map((line) => `${line.total} ${line.currency}`).join(" · "),
              open: <Link href={`/booking/office/clients/${encodeURIComponent(client.email || client.name)}`}>Fiche</Link>,
            },
          };
        })}
      />
      <p className="mt-2 text-[12px] text-ink-500">Pas d&apos;identifiant client fournisseur. Les montants restent séparés par devise. Le prénom n&apos;est pas séparé du nom dans ce regroupement.</p>
    </div>
  );
}

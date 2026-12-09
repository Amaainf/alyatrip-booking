import Link from "next/link";
import { loadFlights } from "@/lib/booking/office";

export const dynamic = "force-dynamic";

function one(value: string | string[] | undefined) {
  return (Array.isArray(value) ? value[0] : value) ?? "";
}

export default async function OfficeFlights({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const q = one((await searchParams).q).trim().toLowerCase();
  const flights = (await loadFlights()).filter((flight) =>
    q
      ? [flight.id, flight.guest, flight.email, flight.pnr, flight.reference, flight.orderId]
          .join(" ")
          .toLowerCase()
          .includes(q)
      : true,
  );
  return (
    <div>
      <h1 className="text-[26px] font-bold text-ink-950">Vols</h1>
      <p className="mt-2 text-[14px] text-ink-500">{flights.length} billets</p>
      <form action="/booking/office/flights" className="mt-4 flex flex-wrap gap-2">
        <input
          className="min-w-[240px] rounded-lg border border-ink-200 bg-white px-3 py-2 text-[14px] text-ink-950"
          name="q"
          defaultValue={q}
          placeholder="Id, PNR, nom, e-mail"
        />
        <button className="rounded-lg bg-ink-950 px-4 py-2 text-[14px] font-medium text-white" type="submit">
          Chercher
        </button>
      </form>
      <div className="mt-4 overflow-x-auto rounded-xl border border-ink-200 bg-white">
        <table className="w-full text-left text-[13px]">
          <thead className="border-b border-ink-100 text-ink-400">
            <tr>
              <th className="px-3 py-2 font-medium">Client</th>
              <th className="px-3 py-2 font-medium">Trajet</th>
              <th className="px-3 py-2 font-medium">Départ</th>
              <th className="px-3 py-2 font-medium">PNR</th>
              <th className="px-3 py-2 font-medium">Statut</th>
              <th className="px-3 py-2 font-medium">Prix</th>
            </tr>
          </thead>
          <tbody>
            {flights.map((flight) => (
              <tr key={flight.id} className="border-b border-ink-50">
                <td className="px-3 py-2">
                  <Link href={`/booking/office/flights/${encodeURIComponent(flight.id)}`} className="font-medium text-ink-950">
                    {flight.guest || flight.email || flight.id}
                  </Link>
                </td>
                <td className="px-3 py-2">{flight.route}</td>
                <td className="px-3 py-2">{flight.when}</td>
                <td className="px-3 py-2 font-mono">{flight.pnr}</td>
                <td className="px-3 py-2">{flight.status}</td>
                <td className="px-3 py-2">{flight.price}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

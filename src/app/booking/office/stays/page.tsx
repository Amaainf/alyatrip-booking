import Link from "next/link";
import { searchStays } from "@/lib/booking/office";
import { listOpsEvents } from "@/lib/booking/record";

export const dynamic = "force-dynamic";

function one(value: string | string[] | undefined) {
  return (Array.isArray(value) ? value[0] : value) ?? "";
}

export default async function OfficeStays({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const q = one((await searchParams).q).trim();
  const [stays, events] = await Promise.all([
    searchStays(q),
    listOpsEvents(),
  ]);
  const errors = events.filter((event) =>
    q ? `${event.clientReference} ${event.message}`.toLowerCase().includes(q.toLowerCase()) : true,
  );

  return (
    <div>
      <h1 className="text-[26px] font-bold text-ink-950">Séjours</h1>
      <p className="mt-2 text-[14px] text-ink-500">
        {q ? `${stays.length} résultat${stays.length > 1 ? "s" : ""}` : `${stays.length} réservations hôtel`}
      </p>
      <form action="/booking/office/stays" className="mt-4 flex flex-wrap gap-2">
        <input
          className="min-w-[240px] rounded-lg border border-ink-200 bg-white px-3 py-2 text-[14px] text-ink-950"
          name="q"
          defaultValue={q}
          placeholder="Id, référence client, nom, e-mail"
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
              <th className="px-3 py-2 font-medium">Hôtel</th>
              <th className="px-3 py-2 font-medium">Dates</th>
              <th className="px-3 py-2 font-medium">Statut</th>
              <th className="px-3 py-2 font-medium">Prix</th>
            </tr>
          </thead>
          <tbody>
            {stays.map((stay) => (
              <tr key={stay.id} className="border-b border-ink-50">
                <td className="px-3 py-2">
                  <Link href={`/booking/office/stays/${encodeURIComponent(stay.id)}`} className="font-medium text-ink-950">
                    {stay.guest || stay.email || stay.id}
                  </Link>
                </td>
                <td className="px-3 py-2">{stay.hotel}</td>
                <td className="px-3 py-2">{stay.checkin}{stay.checkout ? ` → ${stay.checkout}` : ""}</td>
                <td className="px-3 py-2">{stay.status || "—"}</td>
                <td className="px-3 py-2">{stay.price || "—"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {errors.length > 0 ? (
        <section className="mt-6">
          <h2 className="text-[16px] font-semibold text-ink-950">Erreurs prebook / book</h2>
          <ul className="mt-2 overflow-hidden rounded-xl border border-ink-200 bg-white">
            {errors.slice(0, 8).map((event) => (
              <li key={`${event.at}-${event.clientReference}`} className="border-b border-ink-50 px-4 py-2 text-[13px]">
                <span className="font-medium text-ink-950">{event.step}</span>
                <span className="text-ink-500"> · {event.clientReference} · HTTP {event.status ?? "—"} · code {event.code ?? "—"}</span>
                <p className="text-ink-700">{event.message}</p>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </div>
  );
}

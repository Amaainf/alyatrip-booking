import { loadClients, loadFlights, loadStays } from "@/lib/booking/office";

export const dynamic = "force-dynamic";

export default async function OfficeClients() {
  const [stays, flights] = await Promise.all([loadStays(), loadFlights()]);
  const clients = await loadClients(stays, flights);
  return (
    <div>
      <h1 className="text-[26px] font-bold text-ink-950">Clients</h1>
      <p className="mt-2 text-[14px] text-ink-500">{clients.length} clients, regroupés par e-mail</p>
      <div className="mt-4 overflow-x-auto rounded-xl border border-ink-200 bg-white">
        <table className="w-full text-left text-[13px]">
          <thead className="border-b border-ink-100 text-ink-400">
            <tr>
              <th className="px-3 py-2 font-medium">Nom</th>
              <th className="px-3 py-2 font-medium">E-mail</th>
              <th className="px-3 py-2 font-medium">Séjours</th>
              <th className="px-3 py-2 font-medium">Vols</th>
            </tr>
          </thead>
          <tbody>
            {clients.map((client) => (
              <tr key={client.email || client.name} className="border-b border-ink-50">
                <td className="px-3 py-2">{client.name || "—"}</td>
                <td className="px-3 py-2">{client.email || "—"}</td>
                <td className="px-3 py-2">{client.stays}</td>
                <td className="px-3 py-2">{client.flights}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

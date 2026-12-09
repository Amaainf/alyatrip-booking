import Link from "next/link";
import {
  asList,
  loadCityPrices,
  loadCountries,
  loadCurrencies,
  loadGuests,
  loadHotelsReport,
  loadLoyalty,
  loadPartners,
  loadRoomMatches,
  loadScoreProfile,
  loadSupply,
  rec,
  str,
  type Live,
} from "@/lib/booking/office-tools";

const field = "rounded-lg border border-ink-200 bg-white px-3 py-2 text-[14px] text-ink-950";

function Grid({ columns, rows }: { columns: string[]; rows: string[][] }) {
  if (rows.length === 0) return <p className="mt-3 text-[14px] text-ink-500">Aucun résultat.</p>;
  return (
    <div className="mt-4 overflow-x-auto rounded-xl border border-ink-200 bg-white">
      <table className="w-full text-left text-[13px]">
        <thead className="border-b border-ink-100 text-ink-400">
          <tr>
            {columns.map((column) => (
              <th key={column} className="px-3 py-2 font-medium">{column}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, index) => (
            <tr key={index} className="border-b border-ink-50">
              {row.map((cell, cellIndex) => (
                <td key={cellIndex} className="px-3 py-2">{cell || "—"}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function Note({ text }: { text: string }) {
  return <p className="mt-3 rounded-lg border border-ink-200 bg-white px-3 py-2 text-[14px] text-ink-700">{text}</p>;
}

function Title({ children }: { children: string }) {
  return <h1 className="text-[26px] font-bold text-ink-950">{children}</h1>;
}

function cell(value: unknown): string {
  if (typeof value === "boolean") return value ? "oui" : "non";
  if (typeof value === "object" && value !== null) return "";
  return str(value);
}

function objectRows(payload: unknown, limit = 40): { columns: string[]; rows: string[][] } {
  const list = asList(payload);
  if (list.length > 0) {
    const keys = Object.keys(rec(list[0])).slice(0, 6);
    if (keys.length > 0) {
      return {
        columns: keys,
        rows: list.slice(0, limit).map((item) => keys.map((key) => cell(rec(item)[key]))),
      };
    }
  }
  const row = rec(Array.isArray(payload) ? payload[0] : payload);
  return {
    columns: ["Champ", "Valeur"],
    rows: Object.entries(row)
      .slice(0, limit)
      .map(([key, value]) => [key, typeof value === "object" ? JSON.stringify(value).slice(0, 180) : str(value)]),
  };
}

function Result({ result }: { result: Live<unknown> }) {
  if (!result.ok) return <Note text={result.error} />;
  const table = objectRows(result.data);
  return <Grid columns={table.columns} rows={table.rows} />;
}

export async function AnalyticsScreen({ from, to }: { from: string; to: string }) {
  const report = await loadHotelsReport(from, to);
  const hotels = report.ok ? asList(report.data) : [];
  return (
    <div>
      <Title>Analytique</Title>
      <p className="mt-2 text-[14px] text-ink-500">Hôtels les plus réservés sur la période.</p>
      <form action="/booking/office/map/analytics" className="mt-4 flex flex-wrap gap-2">
        <input className={field} type="date" name="from" defaultValue={from} />
        <input className={field} type="date" name="to" defaultValue={to} />
        <button className="rounded-lg bg-ink-950 px-4 py-2 text-[14px] font-medium text-white" type="submit">Voir</button>
      </form>
      {report.ok ? (
        <Grid
          columns={["Hôtel", "Ville", "Pays", "Réservations", "Ventes"]}
          rows={hotels.map((item) => {
            const row = rec(item);
            return [str(row.name), str(row.city), str(row.country), str(row.total), `${str(row.sales)} ${str(row.currency)}`.trim()];
          })}
        />
      ) : (
        <Note text={report.error} />
      )}
    </div>
  );
}

export async function LoyaltyScreen() {
  const [guests, program] = await Promise.all([loadGuests(), loadLoyalty()]);
  const rows = guests.ok ? asList(guests.data) : [];
  return (
    <div>
      <Title>Fidélité</Title>
      <p className="mt-2 text-[14px] text-ink-500">{rows.length} clients dans le programme.</p>
      <Link href="/booking/office/clients" className="mt-2 inline-block text-[14px] font-medium text-ink-900">
        Clients des réservations
      </Link>
      {guests.ok ? (
        <Grid
          columns={["Nom", "E-mail", "Id"]}
          rows={rows.map((item) => {
            const row = rec(item);
            return [
              [str(row.firstName), str(row.lastName)].filter(Boolean).join(" ") || str(row.name),
              str(row.email),
              str(row.id) || str(row.guestId),
            ];
          })}
        />
      ) : (
        <Note text={guests.error} />
      )}
      <h2 className="mt-6 text-[16px] font-semibold text-ink-950">Programme</h2>
      {program.ok ? <Result result={program} /> : <Note text={program.error} />}
    </div>
  );
}

export async function CatalogScreen({ q, kind }: { q: string; kind: string }) {
  const selected = kind === "currencies" ? "currencies" : "countries";
  const result = selected === "currencies" ? await loadCurrencies() : await loadCountries();
  const needle = q.trim().toLowerCase();
  const rows = (result.ok ? asList(result.data) : []).filter((item) => {
    if (!needle) return true;
    const row = rec(item);
    return [str(row.code), str(row.name), str(row.currency)].join(" ").toLowerCase().includes(needle);
  });
  return (
    <div>
      <Title>Catalogue</Title>
      <form action="/booking/office/map/catalog" className="mt-4 flex flex-wrap gap-2">
        <input className={field} name="q" defaultValue={q} placeholder="Pays ou devise" />
        <button className={field} name="kind" value="countries" type="submit">Pays</button>
        <button className={field} name="kind" value="currencies" type="submit">Devises</button>
      </form>
      {result.ok ? (
        <Grid
          columns={selected === "currencies" ? ["Code", "Devise"] : ["Code", "Pays"]}
          rows={rows.slice(0, 80).map((item) => {
            const row = rec(item);
            return selected === "currencies"
              ? [str(row.code), str(row.currency)]
              : [str(row.code), str(row.name)];
          })}
        />
      ) : (
        <Note text={result.error} />
      )}
    </div>
  );
}

export async function MatchScreen({ hotelId }: { hotelId: string }) {
  const [partners, score] = await Promise.all([loadPartners(), loadScoreProfile()]);
  const list = partners.ok ? asList(partners.data) : [];
  const matches = hotelId ? await loadRoomMatches(hotelId) : null;
  return (
    <div>
      <Title>Matching</Title>
      <p className="mt-2 text-[14px] text-ink-500">{list.length} partenaires de matching hôtel.</p>
      {partners.ok ? (
        <Grid
          columns={["Partenaire", "Correspondances"]}
          rows={list.map((item) => {
            const row = rec(item);
            return [str(row.partner), str(row.mappings)];
          })}
        />
      ) : (
        <Note text={partners.error} />
      )}
      <h2 className="mt-6 text-[16px] font-semibold text-ink-950">Profil de score des chambres</h2>
      {score.ok ? <Result result={score} /> : <Note text={score.error} />}
      <h2 className="mt-6 text-[16px] font-semibold text-ink-950">Correspondances d’un hôtel</h2>
      <form action="/booking/office/map/match" className="mt-3 flex flex-wrap gap-2">
        <input className={field} name="hotelId" defaultValue={hotelId} placeholder="Id hôtel" />
        <button className="rounded-lg bg-ink-950 px-4 py-2 text-[14px] font-medium text-white" type="submit">Voir</button>
      </form>
      {matches ? <Result result={matches} /> : null}
    </div>
  );
}

export async function PricesScreen({ country, city }: { country: string; city: string }) {
  const result = country && city ? await loadCityPrices(country, city) : null;
  return (
    <div>
      <Title>Prix</Title>
      <p className="mt-2 text-[14px] text-ink-500">Indice de prix d’une ville.</p>
      <form action="/booking/office/map/prices" className="mt-4 flex flex-wrap gap-2">
        <input className={`${field} w-24`} name="country" defaultValue={country || "FR"} placeholder="FR" />
        <input className={field} name="city" defaultValue={city} placeholder="Paris" />
        <button className="rounded-lg bg-ink-950 px-4 py-2 text-[14px] font-medium text-white" type="submit">Voir</button>
      </form>
      {result ? <Result result={result} /> : null}
    </div>
  );
}

export async function SupplyScreen() {
  const result = await loadSupply();
  return (
    <div>
      <Title>Réglages</Title>
      <p className="mt-2 text-[14px] text-ink-500">Réglages d’offre du compte.</p>
      {result.ok ? <Result result={result} /> : <Note text={result.error} />}
    </div>
  );
}

import Link from "next/link";
import { LoyaltyForm, SupplyForm } from "@/components/booking/office/AccountForms";
import { MatchNav } from "@/components/booking/office/MatchNav";
import { hasPermission } from "@/lib/actions/permissions";
import { getOfficeUser } from "@/lib/auth/guard";
import { parseHotelsAnalytics } from "@/lib/booking/analytics-parse";
import { hotelRollup, moneyLabel } from "@/lib/booking/dashboard";
import { loadStays } from "@/lib/booking/office";
import { explainOfficeError } from "@/lib/booking/office-errors";
import { loyaltyFields, maskEmailAddress, matchStatus, pointsFields, supplyFlag } from "@/lib/booking/step1";
import { isNuiteeDryRun } from "@/lib/nuitee/client";
import { getNuiteeEnvironment } from "@/lib/nuitee/environment";
import {
  asList,
  loadCityPrices,
  loadCountries,
  loadCurrencies,
  loadGuestPoints,
  loadGuests,
  loadHotelsReport,
  loadLoyalty,
  loadMatchJob,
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
  const parsed = report.ok ? parseHotelsAnalytics(report.data) : null;
  let local: ReturnType<typeof hotelRollup> = [];
  let localError = "";
  try {
    local = hotelRollup(await loadStays());
  } catch (err) {
    localError = err instanceof Error ? explainOfficeError(err.message) : "Les séjours n'ont pas pu être chargés.";
  }
  return (
    <div>
      <Title>Analytique</Title>
      <p className="mt-2 text-[14px] text-ink-500">POST /analytics/hotels, puis un décompte local des séjours déjà chargés. Les devises ne sont pas additionnées.</p>
      <form action="/booking/office/map/analytics" className="mt-4 flex flex-wrap gap-2">
        <input className={field} type="date" name="from" defaultValue={from} />
        <input className={field} type="date" name="to" defaultValue={to} />
        <button className="rounded-lg bg-ink-950 px-4 py-2 text-[14px] font-medium text-white" type="submit">Voir</button>
      </form>
      <h2 className="mt-6 text-[16px] font-semibold text-ink-950">Rapport fournisseur</h2>
      {!report.ok ? <Note text={explainOfficeError(report.error)} /> : null}
      {parsed?.kind === "rows" ? (
        <Grid
          columns={["Hôtel", "Ville", "Pays", "Réservations", "Ventes"]}
          rows={parsed.rows.map((row) => [
            row.name || "Nom non renvoyé",
            row.city || "—",
            row.country || "—",
            row.bookings || "—",
            row.sales ? `${row.sales} ${row.currency || "devise non renvoyée"}` : "—",
          ])}
        />
      ) : null}
      {parsed?.kind === "empty" ? <Note text="Le fournisseur a renvoyé une liste vide pour cette période." /> : null}
      {parsed?.kind === "blocked" ? (
        <Note text="Rapport non appelé. La simulation bloque les POST, donc /analytics/hotels ne part pas chez le fournisseur." />
      ) : null}
      {parsed?.kind === "unparsed" ? (
        <Note text={`Réponse reçue, format non reconnu. Clés : ${parsed.keys.join(", ") || "aucune"}.`} />
      ) : null}
      <h2 className="mt-6 text-[16px] font-semibold text-ink-950">Séjours chargés</h2>
      <p className="mt-1 text-[13px] text-ink-500">Source : GET /bookings/. Ce n&apos;est pas le rapport POST /analytics/hotels.</p>
      {localError ? <Note text={localError} /> : null}
      {!localError && local.length === 0 ? <Note text="Aucun séjour renvoyé." /> : null}
      {local.length > 0 ? (
        <Grid
          columns={["Hôtel", "Réservations", "Montants"]}
          rows={local.map((row) => [
            row.hotel,
            String(row.count),
            row.money.length
              ? row.money.map((line) => `${moneyLabel(line.total)} ${line.currency} (${line.count})`).join(" · ")
              : "Montant absent",
          ])}
        />
      ) : null}
    </div>
  );
}

export async function LoyaltyScreen({ guestId }: { guestId: string }) {
  const [guests, program, user] = await Promise.all([loadGuests(), loadLoyalty(), getOfficeUser()]);
  const rows = guests.ok ? asList(guests.data) : [];
  const programFields = program.ok ? loyaltyFields(program.data) : [];
  const points = guestId ? await loadGuestPoints(guestId) : null;
  const pointRows = points?.ok ? pointsFields(points.data) : [];
  const status = programFields.find((field) => field.label === "Statut")?.value ?? "";
  const rate = programFields.find((field) => field.label === "Taux de cashback")?.value ?? "";
  const writesOpen = getNuiteeEnvironment().name === "SANDBOX" && isNuiteeDryRun();
  const canWrite = user ? hasPermission(user.role, "loyalty.write") : false;
  return (
    <div>
      <Title>Fidélité</Title>
      <p className="mt-2 text-[14px] text-ink-500">{rows.length} clients renvoyés par GET /guests.</p>
      <Link href="/booking/office/clients" className="mt-2 inline-block text-[14px] font-medium text-ink-900">
        Clients des réservations
      </Link>
      <h2 className="mt-6 text-[16px] font-semibold text-ink-950">Programme</h2>
      {program.ok ? (
        programFields.length > 0 ? (
          <dl className="mt-2 rounded-xl border border-ink-200 bg-white">
            {programFields.map((field) => (
              <div key={field.label} className="flex justify-between gap-4 border-b border-ink-50 px-4 py-2 text-[14px]">
                <dt className="text-ink-500">{field.label}</dt>
                <dd>{field.value}</dd>
              </div>
            ))}
          </dl>
        ) : (
          <Note text="Le programme n'a renvoyé ni statut ni taux." />
        )
      ) : (
        <Note text={explainOfficeError(program.error)} />
      )}
      {program.ok ? (
        <LoyaltyForm canWrite={canWrite} writesOpen={writesOpen} currentStatus={status} currentRate={rate} />
      ) : (
        <Note text="La modification du programme n'est pas proposée tant que GET /loyalties ne répond pas." />
      )}
      <h2 className="mt-6 text-[16px] font-semibold text-ink-950">Points d&apos;un client</h2>
      <form action="/booking/office/map/loyalty" className="mt-3 flex flex-wrap gap-2">
        <input className={field} name="guestId" defaultValue={guestId} placeholder="Id client" inputMode="numeric" />
        <button className="rounded-lg bg-ink-950 px-4 py-2 text-[14px] font-medium text-white" type="submit">Voir</button>
      </form>
      {points ? (
        points.ok ? (
          pointRows.length > 0 ? (
            <Grid columns={["Champ", "Valeur"]} rows={pointRows.map((item) => [item.label, item.value])} />
          ) : (
            <Note text="Aucun solde de points dans la réponse." />
          )
        ) : (
          <Note text={explainOfficeError(points.error)} />
        )
      ) : null}
      {guests.ok ? (
        <Grid
          columns={["Nom", "E-mail", "Id"]}
          rows={rows.map((item) => {
            const row = rec(item);
            return [
              [str(row.firstName), str(row.lastName)].filter(Boolean).join(" ") || str(row.name),
              maskEmailAddress(str(row.email)),
              str(row.id) || str(row.guestId),
            ];
          })}
        />
      ) : (
        <Note text={explainOfficeError(guests.error)} />
      )}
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

export async function MatchScreen({ hotelId, jobId }: { hotelId: string; jobId: string }) {
  const [partners, score] = await Promise.all([loadPartners(), loadScoreProfile()]);
  const list = partners.ok ? asList(partners.data) : [];
  const matches = hotelId ? await loadRoomMatches(hotelId) : null;
  const jobReady = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(jobId);
  const job = jobReady ? await loadMatchJob(jobId) : null;
  const jobView = job?.ok ? matchStatus(job.data) : null;
  const jobError = job && !job.ok ? job.error : "";
  return (
    <div>
      <Title>Matching</Title>
      <MatchNav current="" />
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
        {jobId ? <input type="hidden" name="jobId" value={jobId} /> : null}
        <button className="rounded-lg bg-ink-950 px-4 py-2 text-[14px] font-medium text-white" type="submit">Voir</button>
      </form>
      {matches ? <Result result={matches} /> : null}
      <h2 className="mt-6 text-[16px] font-semibold text-ink-950">Statut d&apos;un traitement</h2>
      <p className="mt-1 text-[13px] text-ink-500">
        GET /hotels/match/async/jobs/{"{jobId}"}/status. Le statut affiché est celui renvoyé. Aucun polling automatique.
      </p>
      <form action="/booking/office/map/match" className="mt-3 flex flex-wrap gap-2">
        <input className={field} name="jobId" defaultValue={jobId} placeholder="Id du job" />
        {hotelId ? <input type="hidden" name="hotelId" value={hotelId} /> : null}
        <button className="rounded-lg bg-ink-950 px-4 py-2 text-[14px] font-medium text-white" type="submit">Actualiser</button>
      </form>
      {jobId && !jobReady ? <Note text="Identifiant de job invalide." /> : null}
      {job ? (
        job.ok && jobView ? (
          <div className="mt-3">
            <p className="text-[14px] text-ink-950">Statut : {jobView.status}</p>
            {jobView.reported ? null : <p className="text-[13px] text-ink-500">Le fournisseur n&apos;a pas renvoyé de champ status.</p>}
            <Result result={job} />
          </div>
        ) : (
          <Note text={jobError} />
        )
      ) : null}
      {jobId ? null : (
        <p className="mt-2 text-[14px] text-ink-500">Aucun job consulté. L&apos;API ne fournit pas de liste d&apos;historique.</p>
      )}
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
  const [result, user] = await Promise.all([loadSupply(), getOfficeUser()]);
  const current = result.ok ? supplyFlag(result.data) : null;
  const writesOpen = getNuiteeEnvironment().name === "SANDBOX" && isNuiteeDryRun();
  const canWrite = user ? hasPermission(user.role, "supply.write") : false;
  return (
    <div>
      <Title>Réglages</Title>
      <p className="mt-2 text-[14px] text-ink-500">GET /supply-customization. Seul advancedAccessibility est modifiable.</p>
      {result.ok ? <Result result={result} /> : <Note text={result.error} />}
      <SupplyForm canWrite={canWrite} writesOpen={writesOpen} current={current} />
    </div>
  );
}

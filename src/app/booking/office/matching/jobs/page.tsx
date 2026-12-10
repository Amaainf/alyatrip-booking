import { MatchNav } from "@/components/booking/office/MatchNav";
import { JobPoll } from "@/components/booking/office/JobPoll";
import { jobView, resultText, shouldPoll } from "@/lib/booking/matching";
import { loadHotelJobResult, loadMatchJob, loadRoomJob } from "@/lib/booking/office-tools";

export const dynamic = "force-dynamic";

function one(value: string | string[] | undefined) {
  return (Array.isArray(value) ? value[0] : value) ?? "";
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default async function JobsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const query = await searchParams;
  const jobId = one(query.jobId).trim();
  const kind = one(query.kind) === "room" ? "room" : "hotel";
  const valid = UUID.test(jobId);
  const loaded = valid ? (kind === "room" ? await loadRoomJob(jobId) : await loadMatchJob(jobId)) : null;
  const view = loaded?.ok ? jobView(loaded.data) : null;
  let result = "";
  if (loaded?.ok && view && !shouldPoll(view.status, 0)) {
    const downloaded = kind === "hotel" ? await loadHotelJobResult(jobId) : loaded;
    result = downloaded.ok ? resultText(downloaded.data) : "";
  }

  return (
    <div>
      <h1 className="text-[26px] font-bold text-ink-950">Jobs de matching</h1>
      <p className="mt-2 text-[14px] text-ink-500">
        Hôtel : GET /hotels/match/async/jobs/{"{jobId}"}/status. Chambre : GET /rooms/match/async/jobs/{"{jobId}"}. Pas de liste de jobs.
      </p>
      <MatchNav current="/booking/office/matching/jobs" />
      <form action="/booking/office/matching/jobs" className="mt-4 flex flex-wrap gap-2">
        <input className="min-w-[240px] rounded-lg border border-ink-200 bg-white px-3 py-2 text-[14px]" name="jobId" defaultValue={jobId} placeholder="Id du job" />
        <select className="rounded-lg border border-ink-200 bg-white px-3 py-2 text-[14px]" name="kind" defaultValue={kind}>
          <option value="hotel">Hôtel</option>
          <option value="room">Chambre</option>
        </select>
        <button className="rounded-lg bg-ink-950 px-4 py-2 text-[14px] font-medium text-white" type="submit">Actualiser</button>
      </form>
      {!jobId ? <p className="mt-3 text-[14px] text-ink-500">Aucun job consulté. L&apos;API ne fournit pas d&apos;historique.</p> : null}
      {jobId && !valid ? <p className="mt-3 text-[14px] text-rose-700">Identifiant de job invalide.</p> : null}
      {loaded && !loaded.ok ? <p className="mt-3 text-[14px] text-rose-700">{loaded.error}</p> : null}
      {view ? <JobPoll jobId={jobId} kind={kind} initial={view} initialResult={result} /> : null}
    </div>
  );
}

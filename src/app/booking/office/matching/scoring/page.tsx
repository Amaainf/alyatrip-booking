import { MatchNav } from "@/components/booking/office/MatchNav";
import { ScoringForm } from "@/components/booking/office/ScoringForm";
import { hasPermission } from "@/lib/actions/permissions";
import { getOfficeUser } from "@/lib/auth/guard";
import { scoringView } from "@/lib/booking/matching";
import { explainOfficeError } from "@/lib/booking/office-errors";
import { loadScoreProfile } from "@/lib/booking/office-tools";
import { isNuiteeDryRun } from "@/lib/nuitee/client";
import { getNuiteeEnvironment } from "@/lib/nuitee/environment";

export const dynamic = "force-dynamic";

export default async function ScoringPage() {
  const [loaded, user] = await Promise.all([loadScoreProfile(), getOfficeUser()]);
  const view = loaded.ok ? scoringView(loaded.data) : null;
  const canWrite = user ? hasPermission(user.role, "match.write") : false;
  const writesOpen = getNuiteeEnvironment().name === "SANDBOX" && isNuiteeDryRun();

  return (
    <div>
      <h1 className="text-[26px] font-bold text-ink-950">Profil de score</h1>
      <p className="mt-2 text-[14px] text-ink-500">GET /rooms/match/async/scoring-profile.</p>
      <MatchNav current="/booking/office/matching/scoring" />
      {!loaded.ok ? <p className="mt-3 text-[14px] text-rose-700">{explainOfficeError(loaded.error)}</p> : null}
      {view ? (
        <div className="mt-4">
          {view.weights.length > 0 ? (
            <dl className="rounded-xl border border-ink-200 bg-white">
              {view.weights.map((field) => (
                <div key={field.label} className="flex justify-between gap-4 border-b border-ink-50 px-4 py-2 text-[14px]">
                  <dt className="text-ink-500">{field.label}</dt>
                  <dd>{field.value}</dd>
                </div>
              ))}
            </dl>
          ) : null}
          <p className="mt-3 text-[14px] text-ink-700">
            Seuil auto : {view.autoThreshold || "non renvoyé"}
          </p>
          <p className="mt-1 text-[14px] text-ink-700">
            Assouplis : {view.softened === null ? "non renvoyés" : view.softened.length ? view.softened.join(", ") : "aucun"}
          </p>
          {view.missing.length > 0 ? (
            <ul className="mt-3 text-[13px] text-ink-500">
              {view.missing.map((item) => <li key={item}>{item}</li>)}
            </ul>
          ) : null}
          {canWrite && view.weights.length > 0 ? (
            <ScoringForm
              weights={view.weights}
              softened={view.softened ?? []}
              autoThreshold={view.autoThreshold}
              writesOpen={writesOpen}
            />
          ) : (
            <p className="mt-4 text-[14px] text-ink-500">
              {canWrite
                ? "Pas d'enregistrement : aucun poids renvoyé à renvoyer tel quel."
                : "La modification du profil est réservée à un administrateur, et seulement lorsque des poids sont renvoyés."}
            </p>
          )}
        </div>
      ) : null}
    </div>
  );
}

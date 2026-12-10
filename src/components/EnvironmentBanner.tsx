import { isNuiteeDryRun } from "@/lib/nuitee/client";
import { getNuiteeEnvironment } from "@/lib/nuitee/environment";

export function EnvironmentBanner() {
  const env = getNuiteeEnvironment();
  const dryRun = isNuiteeDryRun();
  const tone =
    env.name === "PRODUCTION"
      ? "border-rose-700 bg-rose-700 text-white"
      : env.name === "UNKNOWN"
        ? "border-rose-300 bg-rose-50 text-rose-800"
        : "border-amber-300 bg-amber-50 text-amber-900";

  return (
    <div className={`mb-4 rounded-lg border px-4 py-2 text-[13px] font-medium ${tone}`}>
      <p>Environnement AlyaTrip : {env.name}. {env.reason}</p>
      {dryRun ? (
        <p className="mt-1">Simulation active : aucun POST, PUT ou DELETE n&apos;est envoyé à AlyaTrip.</p>
      ) : null}
      {env.name === "UNKNOWN" ? <p className="mt-1">Écritures bloquées.</p> : null}
    </div>
  );
}

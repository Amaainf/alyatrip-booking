import { OfficeFrame } from "@/components/booking/office/OfficeFrame";
import { requirePageUser } from "@/lib/auth/guard";
import { listOpsEvents } from "@/lib/booking/record";
import { ensureMariaDbSchema } from "@/lib/db/ensure-mariadb";
import { isNuiteeDryRun } from "@/lib/nuitee/client";
import { getNuiteeEnvironment } from "@/lib/nuitee/environment";

export default async function OfficeLayout({ children }: { children: React.ReactNode }) {
  const user = await requirePageUser();
  // Schema bootstrap belongs to an authenticated, controlled context. Public
  // reads never create tables. The login route also bootstraps on first sign-in.
  await ensureMariaDbSchema().catch(() => undefined);
  const events = await listOpsEvents().catch(() => []);
  const env = getNuiteeEnvironment();
  return (
    <OfficeFrame role={user.role} email={user.email} env={env.name} dryRun={isNuiteeDryRun()} alerts={events.length}>
      {children}
    </OfficeFrame>
  );
}

import Link from "next/link";
import { API_GROUPS, officeHref } from "@/lib/booking/endpoint-map";

export const dynamic = "force-dynamic";

export default function OfficeHome() {
  return (
    <div>
      <h1 className="text-[26px] font-bold text-ink-950">Backoffice</h1>
      <p className="mt-2 text-[14px] text-ink-500">Réservations, matching, prix et réglages du compte.</p>
      <div className="mt-6 grid gap-3 sm:grid-cols-2">
        {API_GROUPS.map((group) => (
          <Link key={group.id} href={officeHref(group)} className="rounded-xl border border-ink-200 bg-white p-5">
            <p className="text-[16px] font-semibold text-ink-950">{group.label}</p>
          </Link>
        ))}
      </div>
    </div>
  );
}

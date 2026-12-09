import Link from "next/link";
import { API_GROUPS, officeHref } from "@/lib/booking/endpoint-map";

export default function OfficeLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="mx-auto flex max-w-[1200px] flex-col gap-6 px-4 py-8 sm:px-6 lg:flex-row">
      <aside className="lg:w-52 lg:shrink-0">
        <nav className="flex flex-wrap gap-1 lg:flex-col">
          <Link href="/booking/office" className="rounded-lg px-3 py-2 text-[14px] font-medium text-ink-800 hover:bg-white">
            Accueil
          </Link>
          {API_GROUPS.map((group) => (
            <Link
              key={group.id}
              href={officeHref(group)}
              className="rounded-lg px-3 py-2 text-[14px] font-medium text-ink-800 hover:bg-white"
            >
              {group.label}
            </Link>
          ))}
          <Link href="/ops" className="rounded-lg px-3 py-2 text-[14px] font-medium text-ink-800 hover:bg-white">
            OPS
          </Link>
          <Link href="/booking" className="rounded-lg px-3 py-2 text-[13px] text-ink-500 hover:bg-white">
            Site public
          </Link>
        </nav>
      </aside>
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  );
}

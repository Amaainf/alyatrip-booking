"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useMemo, useState } from "react";
import { ChevronRight } from "lucide-react";
import { endpoints, groups } from "@/lib/catalog";
import MethodBadge from "./MethodBadge";

export default function DocsSidebar({ activeId }: { activeId?: string }) {
  const pathname = usePathname();
  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>(() => {
    const initial: Record<string, boolean> = {};
    for (const g of groups) {
      initial[g.slug] =
        g.slug === "search" || g.slug === "booking" || g.slug === "hotel-data";
    }
    return initial;
  });

  const grouped = useMemo(
    () =>
      groups.map((g) => ({
        group: g,
        items: endpoints.filter((e) => e.groupSlug === g.slug),
      })),
    [],
  );

  return (
    <nav className="flex flex-col gap-1">
      <Link
        href="/docs"
        className={`mb-1 rounded-lg px-2.5 py-1.5 text-sm font-medium transition ${
          pathname === "/docs"
            ? "bg-nc-50 text-nc-800"
            : "text-ink-600 hover:bg-ink-50 hover:text-ink-900"
        }`}
      >
        Overview
      </Link>
      <Link
        href="/docs/concepts"
        className={`mb-1 rounded-lg px-2.5 py-1.5 text-sm font-medium transition ${
          pathname === "/docs/concepts"
            ? "bg-nc-50 text-nc-800"
            : "text-ink-600 hover:bg-ink-50 hover:text-ink-900"
        }`}
      >
        Core concepts
      </Link>

      {grouped.map(({ group, items }) => {
        const isOpen = openGroups[group.slug];
        return (
          <div key={group.slug}>
            <button
              type="button"
              onClick={() =>
                setOpenGroups((s) => ({ ...s, [group.slug]: !s[group.slug] }))
              }
              className="flex w-full items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-left text-[13px] font-semibold text-ink-900 transition hover:bg-ink-50"
            >
              <ChevronRight
                className={`h-3.5 w-3.5 shrink-0 text-ink-400 transition-transform ${
                  isOpen ? "rotate-90" : ""
                }`}
              />
              <span className="flex-1 truncate">{group.title}</span>
              <span className="rounded bg-ink-100 px-1.5 py-0.5 font-mono text-[10px] text-ink-500">
                {items.length}
              </span>
            </button>

            {isOpen ? (
              <ul className="ml-3.5 mt-0.5 flex flex-col gap-px border-l border-ink-200 pl-2.5">
                {items.map((e) => {
                  const href = `/docs/${e.id}`;
                  const active = activeId === e.id || pathname === href;
                  return (
                    <li key={e.id}>
                      <Link
                        href={href}
                        className={`flex items-center gap-2 rounded-md px-2 py-1.5 text-[13px] transition ${
                          active
                            ? "bg-nc-50 font-medium text-nc-800"
                            : "text-ink-600 hover:bg-ink-50 hover:text-ink-900"
                        }`}
                      >
                        <MethodBadge method={e.method} size="xs" />
                        <span className="truncate">{e.name}</span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            ) : null}
          </div>
        );
      })}
    </nav>
  );
}

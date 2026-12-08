"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { ChevronRight, Search } from "lucide-react";
import type { DocPage } from "@/lib/docs";

interface Props {
  sections: { id: string; label: string; pages: DocPage[] }[];
  activeSlug?: string;
}

export default function OfficialSidebar({ sections, activeSlug }: Props) {
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState<Record<string, boolean>>({});

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return null;
    return sections
      .map((s) => ({
        ...s,
        pages: s.pages.filter(
          (p) =>
            p.title.toLowerCase().includes(q) ||
            p.body.toLowerCase().includes(q),
        ),
      }))
      .filter((s) => s.pages.length > 0);
  }, [query, sections]);

  function toggle(id: string) {
    setOpen((s) => ({ ...s, [id]: !s[id] }));
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="relative">
        <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-ink-400" />
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Filter pages…"
          className="w-full rounded-lg border border-ink-200 bg-white py-1.5 pr-2.5 pl-8 text-[13px] text-ink-900 outline-none transition placeholder:text-ink-400 focus:border-nc-400 focus:ring-2 focus:ring-nc-100"
        />
      </div>

      {filtered ? (
        filtered.length === 0 ? (
          <p className="px-1 py-4 text-[13px] text-ink-500">
            No page matches “{query}”.
          </p>
        ) : (
          <nav className="flex flex-col gap-4">
            {filtered.map((s) => (
              <div key={s.id}>
                <p className="px-2 text-[11px] font-semibold tracking-wide text-ink-400 uppercase">
                  {s.label}
                </p>
                <ul className="mt-1.5 flex flex-col">
                  {s.pages.map((p) => (
                    <li key={p.slug}>
                      <Link
                        href={`/doc/${p.slug}`}
                        className={`block truncate rounded-md px-2 py-1.5 text-[13px] transition ${
                          p.slug === activeSlug
                            ? "bg-nc-50 font-medium text-nc-800"
                            : "text-ink-600 hover:bg-ink-50 hover:text-ink-900"
                        }`}
                      >
                        {p.title}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </nav>
        )
      ) : (
        <nav className="flex flex-col gap-1">
          {sections.map((s) => {
            const isOpen = open[s.id] ?? false;
            const activeHere = s.pages.some((p) => p.slug === activeSlug);
            return (
              <div key={s.id}>
                <button
                  type="button"
                  onClick={() => toggle(s.id)}
                  className="flex w-full items-start gap-1.5 rounded-lg px-2 py-1.5 text-left transition hover:bg-ink-50"
                >
                  <ChevronRight
                    className={`mt-0.5 h-3.5 w-3.5 shrink-0 text-ink-400 transition-transform ${
                      isOpen ? "rotate-90" : ""
                    }`}
                  />
                  <span
                    className={`flex-1 text-[12px] leading-snug font-semibold ${
                      activeHere ? "text-nc-700" : "text-ink-700"
                    }`}
                  >
                    {s.label}
                  </span>
                  <span className="mt-0.5 shrink-0 rounded bg-ink-100 px-1.5 py-0.5 font-mono text-[10px] text-ink-500">
                    {s.pages.length}
                  </span>
                </button>

                {isOpen ? (
                  <ul className="ml-3.5 mt-0.5 flex flex-col border-l border-ink-200 pl-2.5">
                    {s.pages.map((p) => (
                      <li key={p.slug}>
                        <Link
                          href={`/doc/${p.slug}`}
                          className={`block truncate rounded-md px-2 py-1 text-[12.5px] transition ${
                            p.slug === activeSlug
                              ? "bg-nc-50 font-medium text-nc-800"
                              : "text-ink-600 hover:bg-ink-50 hover:text-ink-900"
                          }`}
                        >
                          {p.title}
                        </Link>
                      </li>
                    ))}
                  </ul>
                ) : null}
              </div>
            );
          })}
        </nav>
      )}
    </div>
  );
}

"use client";

import { useEffect, useState } from "react";
import type { DocHeading } from "@/lib/docs";

function slugify(s: string): string {
  return s
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, "")
    .trim()
    .replace(/\s+/g, "-");
}

export default function DocToc({ headings }: { headings: DocHeading[] }) {
  const [active, setActive] = useState<string>("");

  const items = headings.filter((h) => h.level >= 2 && h.level <= 3);

  useEffect(() => {
    if (items.length === 0) return;

    const ids = items.map((h) => slugify(h.text));
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (visible[0]) setActive(visible[0].target.id);
      },
      { rootMargin: "-80px 0px -70% 0px", threshold: 0 },
    );

    for (const id of ids) {
      const el = document.getElementById(id);
      if (el) observer.observe(el);
    }

    return () => observer.disconnect();
  }, [items]);

  if (items.length === 0) return null;

  return (
    <nav className="sticky top-24 hidden h-[calc(100vh-8rem)] w-[220px] shrink-0 overflow-y-auto pb-10 xl:block">
      <p className="mb-2.5 text-[11px] font-semibold tracking-wide text-ink-400 uppercase">
        On this page
      </p>
      <ul className="flex flex-col gap-0.5 border-l border-ink-200">
        {items.map((h) => {
          const id = slugify(h.text);
          const isActive = active === id;
          return (
            <li key={id + h.text}>
              <a
                href={`#${id}`}
                className={`block border-l-2 py-1 text-[12.5px] leading-snug transition ${
                  h.level === 3 ? "pl-6" : "pl-3"
                } ${
                  isActive
                    ? "-ml-px border-nc-500 font-medium text-nc-700"
                    : "-ml-px border-transparent text-ink-500 hover:text-ink-900"
                }`}
              >
                {h.text}
              </a>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

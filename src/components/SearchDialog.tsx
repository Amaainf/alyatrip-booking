"use client";

import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { Search, CornerDownLeft } from "lucide-react";
import { endpoints, groups } from "@/lib/catalog";
import MethodBadge from "./MethodBadge";

export default function SearchDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [cursor, setCursor] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return endpoints.slice(0, 25);
    const terms = q.split(/\s+/);
    return endpoints
      .filter((e) => {
        const hay = [e.name, e.path, e.method, e.group, e.description, ...e.tags]
          .join(" ")
          .toLowerCase();
        return terms.every((t) => hay.includes(t));
      })
      .slice(0, 40);
  }, [query]);

  // Reset the dialog when it opens, and reset the highlighted row whenever
  // the query changes. Adjusting state during render is the React-recommended
  // pattern and avoids a cascading render from an effect.
  const [wasOpen, setWasOpen] = useState(open);
  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) {
      setQuery("");
      setCursor(0);
    }
  }

  const [lastQuery, setLastQuery] = useState(query);
  if (query !== lastQuery) {
    setLastQuery(query);
    setCursor(0);
  }

  // Focus the input once the dialog is mounted and visible.
  useEffect(() => {
    if (open) {
      requestAnimationFrame(() => inputRef.current?.focus());
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;

    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
      } else if (e.key === "ArrowDown") {
        e.preventDefault();
        setCursor((c) => Math.min(c + 1, results.length - 1));
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        setCursor((c) => Math.max(c - 1, 0));
      } else if (e.key === "Enter") {
        e.preventDefault();
        const target = results[cursor];
        if (target) {
          router.push(`/docs/${target.id}`);
          onClose();
        }
      }
    }

    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [open, results, cursor, router, onClose]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center px-4 pt-[12vh]">
      <button
        type="button"
        aria-label="Close search"
        onClick={onClose}
        className="absolute inset-0 bg-ink-950/40 backdrop-blur-sm"
      />

      <div className="relative w-full max-w-2xl overflow-hidden rounded-2xl border border-ink-200 bg-white shadow-2xl shadow-ink-900/10">
        <div className="flex items-center gap-3 border-b border-ink-200 px-4">
          <Search className="h-4 w-4 shrink-0 text-ink-400" />
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search endpoints, paths, tags…"
            className="h-13 w-full bg-transparent py-4 text-[15px] text-ink-900 outline-none placeholder:text-ink-400"
          />
          <kbd className="hidden shrink-0 rounded border border-ink-200 bg-ink-50 px-1.5 py-0.5 font-mono text-[10px] text-ink-400 sm:block">
            ESC
          </kbd>
        </div>

        <div className="nc-scroll-thin max-h-[52vh] overflow-y-auto p-2">
          {results.length === 0 ? (
            <p className="px-3 py-8 text-center text-sm text-ink-500">
              No endpoint matches “{query}”.
            </p>
          ) : (
            <ul>
              {results.map((e, i) => (
                <li key={e.id}>
                  <button
                    type="button"
                    onClick={() => {
                      router.push(`/docs/${e.id}`);
                      onClose();
                    }}
                    onMouseEnter={() => setCursor(i)}
                    className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left transition ${
                      i === cursor ? "bg-nc-50" : "hover:bg-ink-50"
                    }`}
                  >
                    <MethodBadge method={e.method} size="xs" />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[13px] font-medium text-ink-900">
                        {e.name}
                      </span>
                      <span className="block truncate font-mono text-[11px] text-ink-400">
                        {e.path}
                      </span>
                    </span>
                    <span className="shrink-0 rounded bg-ink-100 px-1.5 py-0.5 text-[10px] font-medium text-ink-500">
                      {e.group}
                    </span>
                    {i === cursor ? (
                      <CornerDownLeft className="h-3.5 w-3.5 shrink-0 text-ink-400" />
                    ) : null}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="flex items-center gap-4 border-t border-ink-200 bg-ink-50/50 px-4 py-2.5 text-[11px] text-ink-500">
          <span className="flex items-center gap-1">
            <kbd className="rounded border border-ink-200 bg-white px-1 py-0.5 font-mono">↑↓</kbd>
            navigate
          </span>
          <span className="flex items-center gap-1">
            <kbd className="rounded border border-ink-200 bg-white px-1 py-0.5 font-mono">↵</kbd>
            open
          </span>
          <span className="ml-auto hidden sm:block">
            {endpoints.length} endpoints · {groups.length} APIs
          </span>
        </div>
      </div>
    </div>
  );
}

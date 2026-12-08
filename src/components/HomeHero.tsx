"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import {
  ArrowRight,
  BookOpen,
  Download,
  Terminal,
  Package,
  Building2,
  Utensils,
  Plane,
} from "lucide-react";
import { endpoints, groups } from "@/lib/catalog";
import MethodBadge from "./MethodBadge";

const SECTIONS = [
  {
    href: "/doc",
    icon: BookOpen,
    title: "API documentation",
    body: "Query endpoints directly from the docs. Everything you need to get started is here.",
    cta: "Browse the reference",
    accent: "from-nc-500 to-nc-700",
  },
  {
    href: "/downloads",
    icon: Download,
    title: "Download",
    body: "Download a ready-to-use Postman collection to start making API calls from your local machine.",
    cta: "Get the collection",
    accent: "from-sky-500 to-sky-700",
  },
  {
    href: "/sdks",
    icon: Package,
    title: "Software development kits",
    body: "SDKs in popular programming languages, built for easy integration into your app.",
    cta: "See available SDKs",
    accent: "from-emerald-500 to-emerald-700",
  },
  {
    href: "/guides/hotel-content",
    icon: Building2,
    title: "Hotel content",
    body: "Retrieve hotel details like photos, amenities, ratings, and room information for your customers.",
    cta: "Read the guide",
    accent: "from-amber-500 to-amber-700",
  },
  {
    href: "/downloads#openapi",
    icon: Terminal,
    title: "OpenAPI specifications",
    body: "OpenAPI 3.0 spec files to generate client libraries and explore endpoints.",
    cta: "Download specs",
    accent: "from-rose-500 to-rose-700",
  },
  {
    href: "/guides/recipes",
    icon: Utensils,
    title: "Code recipes",
    body: "Ready-to-use code snippets and step-by-step guides for common integration use cases.",
    cta: "View recipes",
    accent: "from-teal-500 to-teal-700",
  },
];

const PRODUCT_ICONS: Record<string, typeof Building2> = {
  "Hotel Data API": Building2,
  "Search API": Building2,
  "Booking API": Building2,
  "Flights API": Plane,
  "Experiences API": Utensils,
};

export default function HomeHero() {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [focused, setFocused] = useState(false);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    const terms = q.split(/\s+/);
    return endpoints
      .filter((e) => {
        const hay = [e.name, e.path, e.method, e.group, e.description, ...e.tags]
          .join(" ")
          .toLowerCase();
        return terms.every((t) => hay.includes(t));
      })
      .slice(0, 8);
  }, [query]);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setFocused(false);
        setQuery("");
      }
    }
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);

  return (
    <section className="relative overflow-hidden border-b border-ink-200 bg-white">
      <div className="nc-grid-bg absolute inset-0 opacity-70" />
      <div
        className="absolute -top-40 left-1/2 h-[480px] w-[900px] -translate-x-1/2 rounded-full opacity-[0.22] blur-3xl"
        style={{
          background:
            "radial-gradient(closest-side, #806cfa, transparent 70%)",
        }}
      />

      <div className="relative mx-auto max-w-[1100px] px-4 pt-16 pb-14 sm:px-6 sm:pt-24 sm:pb-20">
        <div className="mx-auto max-w-3xl text-center">
          <span className="inline-flex items-center gap-2 rounded-full border border-nc-200 bg-nc-50/80 px-3 py-1 text-[12px] font-medium text-nc-700">
            <span className="h-1.5 w-1.5 rounded-full bg-nc-500" />
            Nuitee Connect v3 · REST API
          </span>

          <h1 className="mt-6 text-[40px] leading-[1.08] font-bold tracking-tight text-ink-950 sm:text-[56px]">
            Build with{" "}
            <span className="bg-gradient-to-r from-nc-600 to-nc-400 bg-clip-text text-transparent">
              Nuitee Connect
            </span>
          </h1>

          <p className="mx-auto mt-5 max-w-2xl text-[17px] leading-relaxed text-ink-500">
            Documentation, SDKs, and integration guides for building with
            Nuitee Connect. Search hotels, flights and experiences, then confirm
            live bookings — all from one REST API.
          </p>

          {/* Search */}
          <div className="relative mx-auto mt-9 max-w-xl">
            <div
              className={`flex items-center gap-3 rounded-xl border bg-white px-4 py-3 shadow-lg shadow-ink-900/5 transition ${
                focused
                  ? "border-nc-400 ring-4 ring-nc-100"
                  : "border-ink-200"
              }`}
            >
              <svg
                className="h-5 w-5 shrink-0 text-ink-400"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
              >
                <circle cx="11" cy="11" r="7" />
                <path d="m20 20-3.5-3.5" strokeLinecap="round" />
              </svg>
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onFocus={() => setFocused(true)}
                onBlur={() => setTimeout(() => setFocused(false), 150)}
                placeholder="Search an endpoint — try &quot;rates&quot; or &quot;prebook&quot;"
                className="min-w-0 flex-1 bg-transparent text-[15px] text-ink-900 outline-none placeholder:text-ink-400"
              />
              {query ? (
                <span className="shrink-0 rounded bg-ink-100 px-1.5 py-0.5 font-mono text-[10px] text-ink-500">
                  {results.length} found
                </span>
              ) : null}
            </div>

            {focused && query && results.length > 0 ? (
              <div className="absolute inset-x-0 top-full z-30 mt-2 overflow-hidden rounded-xl border border-ink-200 bg-white text-left shadow-xl shadow-ink-900/10">
                <ul>
                  {results.map((e) => (
                    <li key={e.id}>
                      <button
                        type="button"
                        onMouseDown={(ev) => ev.preventDefault()}
                        onClick={() => {
                          router.push(`/docs/${e.id}`);
                          setQuery("");
                        }}
                        className="flex w-full items-center gap-3 px-4 py-2.5 transition hover:bg-nc-50"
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
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
          </div>

          <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
            <Link
              href="/doc"
              className="inline-flex items-center gap-2 rounded-lg bg-nc-900 px-5 py-2.5 text-sm font-medium text-white transition hover:bg-nc-800"
            >
              Read the docs
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="/downloads"
              className="inline-flex items-center gap-2 rounded-lg border border-ink-300 bg-white px-5 py-2.5 text-sm font-medium text-ink-800 transition hover:border-ink-400 hover:bg-ink-50"
            >
              <Download className="h-4 w-4" />
              Download collection
            </Link>
          </div>

          <p className="mt-6 font-mono text-[12px] text-ink-400">
            <span className="text-ink-500">Base URL</span>{" "}
            https://api.liteapi.travel/v3.0
          </p>
        </div>

        {/* Section cards */}
        <div className="mt-16 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {SECTIONS.map((s) => (
            <Link
              key={s.href}
              href={s.href}
              className="group nc-card flex flex-col p-5 transition hover:-translate-y-0.5 hover:border-nc-200 hover:shadow-lg hover:shadow-ink-900/5"
            >
              <span
                className={`inline-flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br ${s.accent} text-white shadow-sm`}
              >
                <s.icon className="h-5 w-5" />
              </span>
              <h2 className="mt-4 text-[15px] font-semibold text-ink-900">
                {s.title}
              </h2>
              <p className="mt-1.5 flex-1 text-[13.5px] leading-relaxed text-ink-500">
                {s.body}
              </p>
              <span className="mt-4 inline-flex items-center gap-1.5 text-[13px] font-medium text-nc-700">
                {s.cta}
                <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
              </span>
            </Link>
          ))}
        </div>

        {/* Product strip */}
        <div className="mt-16 border-t border-ink-200 pt-10">
          <div className="flex flex-wrap items-center justify-center gap-x-8 gap-y-5">
            {groups.map((g) => {
              const Icon = PRODUCT_ICONS[g.title] ?? Building2;
              return (
                <Link
                  key={g.slug}
                  href={`/docs/${g.slug}`}
                  className="group flex items-center gap-2.5 text-ink-500 transition hover:text-ink-900"
                >
                  <Icon className="h-4 w-4 text-ink-400 transition group-hover:text-nc-600" />
                  <span className="text-[14px] font-medium">{g.title}</span>
                  <span className="rounded bg-ink-100 px-1.5 py-0.5 font-mono text-[10px] text-ink-500">
                    {endpoints.filter((e) => e.groupSlug === g.slug).length}
                  </span>
                </Link>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}

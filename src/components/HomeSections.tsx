import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  Box,
  Braces,
  Code2,
  FileJson,
  GitBranch,
  Globe,
  LifeBuoy,
  Terminal,
  Webhook,
} from "lucide-react";
import { endpoints, groups } from "@/lib/catalog";
import MethodBadge from "./MethodBadge";

const SDK_LANGS = [
  { name: "Node.js", pkg: "liteapi-node-sdk", href: "/sdks" },
  { name: "Python", pkg: "liteapi-sdk", href: "/sdks" },
  { name: "Go", pkg: "liteapi-go-sdk", href: "/sdks" },
  { name: "Java", pkg: "liteapi-java-sdk", href: "/sdks" },
];

const CODE_RECIPES = [
  {
    title: "Search hotels by city and get live rates",
    desc: "Resolve a destination to hotel IDs, then request availability for your dates.",
    langs: ["node", "python"],
  },
  {
    title: "Complete a booking from prebook to confirmation",
    desc: "Validate a rate, confirm the reservation and retrieve the booking details.",
    langs: ["node", "python"],
  },
  {
    title: "Cancel a booking and read the refund",
    desc: "Cancel a reservation and handle the supplier refund response.",
    langs: ["node"],
  },
  {
    title: "Render hotel photos, amenities and ratings",
    desc: "Pull static hotel content to enrich your search results page.",
    langs: ["node", "python"],
  },
];

export default function HomeSections() {
  const popular = endpoints
    .filter((e) =>
      [
        "search/post-hotels-rates",
        "search/post-hotels-min-rates",
        "booking/post-rates-prebook",
        "booking/post-rates-book",
        "hotel-data/get-data-hotels",
        "hotel-data/get-data-hotel",
      ].includes(e.id),
    )
    .slice(0, 6);

  return (
    <>
      {/* API groups */}
      <section className="border-b border-ink-200 bg-white">
        <div className="mx-auto max-w-[1100px] px-4 py-16 sm:px-6 sm:py-20">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div className="max-w-2xl">
              <h2 className="text-[28px] font-bold tracking-tight text-ink-950 sm:text-[32px]">
                One API, every travel product
              </h2>
              <p className="mt-3 text-[16px] leading-relaxed text-ink-500">
                {endpoints.length} endpoints across {groups.length} API groups,
                documented from the official OpenAPI 3.0 specifications.
              </p>
            </div>
            <Link
              href="/doc"
              className="inline-flex items-center gap-1.5 text-[14px] font-medium text-nc-700 hover:underline"
            >
              View all endpoints
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {groups.map((g) => {
              const n = endpoints.filter((e) => e.groupSlug === g.slug).length;
              return (
                <Link
                  key={g.slug}
                  href={`/docs/${g.slug}`}
                  className="group nc-card p-5 transition hover:-translate-y-0.5 hover:border-nc-200 hover:shadow-lg hover:shadow-ink-900/5"
                >
                  <div className="flex items-center justify-between">
                    <h3 className="text-[15px] font-semibold text-ink-900">
                      {g.title}
                    </h3>
                    <span className="rounded-md bg-ink-100 px-2 py-0.5 font-mono text-[11px] text-ink-500">
                      {n}
                    </span>
                  </div>
                  <p className="mt-2 text-[13.5px] leading-relaxed text-ink-500">
                    {g.desc}
                  </p>
                  <span className="mt-3 inline-flex items-center gap-1 text-[13px] font-medium text-nc-700">
                    Explore
                    <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                  </span>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      {/* Popular endpoints */}
      <section className="border-b border-ink-200 bg-ink-50/50">
        <div className="mx-auto max-w-[1100px] px-4 py-16 sm:px-6 sm:py-20">
          <div className="grid gap-10 lg:grid-cols-[1fr_1.25fr]">
            <div>
              <h2 className="text-[28px] font-bold tracking-tight text-ink-950 sm:text-[32px]">
                Start with the essentials
              </h2>
              <p className="mt-3 text-[16px] leading-relaxed text-ink-500">
                The endpoints behind the core booking workflow. Each one has a
                full reference page with parameters, request body and live
                examples.
              </p>

              <div className="mt-8 space-y-3">
                {[
                  {
                    icon: Terminal,
                    title: "Query endpoints from the docs",
                    desc: "Fill the parameters inline and send the request without leaving the page.",
                    href: "/docs",
                  },
                  {
                    icon: Braces,
                    title: "Generate your own client",
                    desc: "Download the OpenAPI 3.0 spec and generate a typed client in any language.",
                    href: "/downloads#openapi",
                  },
                  {
                    icon: Webhook,
                    title: "React to booking events",
                    desc: "Subscribe to booking.prebook, booking.book and cancellation webhooks.",
                    href: "/guides/recipes",
                  },
                  {
                    icon: Globe,
                    title: "Multi-currency and multi-language",
                    desc: "Serve prices in 60+ currencies and content in 20+ languages.",
                    href: "/guides/hotel-content",
                  },
                ].map((item) => (
                  <Link
                    key={item.title}
                    href={item.href}
                    className="group flex gap-3 rounded-xl border border-ink-200 bg-white p-4 transition hover:border-nc-200 hover:shadow-md hover:shadow-ink-900/5"
                  >
                    <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-nc-50 text-nc-700">
                      <item.icon className="h-4 w-4" />
                    </span>
                    <span>
                      <span className="block text-[14px] font-semibold text-ink-900">
                        {item.title}
                      </span>
                      <span className="mt-0.5 block text-[13px] leading-relaxed text-ink-500">
                        {item.desc}
                      </span>
                    </span>
                  </Link>
                ))}
              </div>
            </div>

            <div>
              <div className="nc-card overflow-hidden">
                <div className="flex items-center gap-2 border-b border-ink-200 bg-ink-50/60 px-4 py-3">
                  <BookOpen className="h-4 w-4 text-ink-400" />
                  <span className="text-[13px] font-semibold text-ink-900">
                    Most used endpoints
                  </span>
                </div>
                <ul className="divide-y divide-ink-100">
                  {popular.map((e) => (
                    <li key={e.id}>
                      <Link
                        href={`/docs/${e.id}`}
                        className="flex items-center gap-3 px-4 py-3 transition hover:bg-nc-50/50"
                      >
                        <MethodBadge method={e.method} size="xs" />
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-[13.5px] font-medium text-ink-900">
                            {e.name}
                          </span>
                          <span className="block truncate font-mono text-[11.5px] text-ink-400">
                            {e.path}
                          </span>
                        </span>
                        <ArrowRight className="h-3.5 w-3.5 shrink-0 text-ink-300" />
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* SDKs */}
      <section className="border-b border-ink-200 bg-white">
        <div className="mx-auto max-w-[1100px] px-4 py-16 sm:px-6 sm:py-20">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div className="max-w-2xl">
              <h2 className="text-[28px] font-bold tracking-tight text-ink-950 sm:text-[32px]">
                Official SDKs
              </h2>
              <p className="mt-3 text-[16px] leading-relaxed text-ink-500">
                Language bindings that wrap Nuitee Connect endpoints — request
                building, response parsing and error handling, so you stay on
                product logic.
              </p>
            </div>
            <Link
              href="/sdks"
              className="inline-flex items-center gap-1.5 text-[14px] font-medium text-nc-700 hover:underline"
            >
              All SDKs
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="mt-9 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {SDK_LANGS.map((s) => (
              <Link
                key={s.name}
                href={s.href}
                className="group nc-card p-5 transition hover:-translate-y-0.5 hover:border-nc-200 hover:shadow-lg hover:shadow-ink-900/5"
              >
                <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-ink-900 text-white">
                  <Code2 className="h-4.5 w-4.5" />
                </span>
                <h3 className="mt-3.5 text-[15px] font-semibold text-ink-900">
                  {s.name}
                </h3>
                <p className="mt-1 font-mono text-[12px] text-ink-400">{s.pkg}</p>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Recipes */}
      <section className="bg-ink-50/50">
        <div className="mx-auto max-w-[1100px] px-4 py-16 sm:px-6 sm:py-20">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div className="max-w-2xl">
              <h2 className="text-[28px] font-bold tracking-tight text-ink-950 sm:text-[32px]">
                Code recipes
              </h2>
              <p className="mt-3 text-[16px] leading-relaxed text-ink-500">
                Ready-to-use snippets and step-by-step guides for the most common
                integration scenarios.
              </p>
            </div>
            <Link
              href="/guides/recipes"
              className="inline-flex items-center gap-1.5 text-[14px] font-medium text-nc-700 hover:underline"
            >
              All recipes
              <ArrowRight className="h-4 w" />
            </Link>
          </div>

          <div className="mt-9 grid gap-4 sm:grid-cols-2">
            {CODE_RECIPES.map((r) => (
              <Link
                key={r.title}
                href="/guides/recipes"
                className="group nc-card p-5 transition hover:-translate-y-0.5 hover:border-nc-200 hover:shadow-lg hover:shadow-ink-900/5"
              >
                <div className="flex items-start justify-between gap-3">
                  <h3 className="text-[15px] font-semibold text-ink-900">
                    {r.title}
                  </h3>
                  <ArrowRight className="mt-0.5 h-4 w-4 shrink-0 text-ink-300 transition group-hover:translate-x-0.5 group-hover:text-nc-600" />
                </div>
                <p className="mt-2 text-[13.5px] leading-relaxed text-ink-500">
                  {r.desc}
                </p>
                <div className="mt-3.5 flex gap-1.5">
                  {r.langs.map((l) => (
                    <span
                      key={l}
                      className="rounded bg-ink-100 px-1.5 py-0.5 font-mono text-[10px] font-medium text-ink-500"
                    >
                      {l}
                    </span>
                  ))}
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Resources */}
      <section className="border-t border-ink-200 bg-white">
        <div className="mx-auto max-w-[1100px] px-4 py-16 sm:px-6 sm:py-20">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[
              {
                icon: FileJson,
                title: "OpenAPI specs",
                desc: "OpenAPI 3.0 files for all 10 API groups.",
                href: "/downloads#openapi",
              },
              {
                icon: Box,
                title: "Postman collection",
                desc: "Every endpoint, ready to import.",
                href: "/downloads",
              },
              {
                icon: GitBranch,
                title: "GitHub",
                desc: "SDKs, examples and the MCP server.",
                href: "https://github.com/liteapi-travel",
                external: true,
              },
              {
                icon: LifeBuoy,
                title: "Support",
                desc: "Dashboard, docs and community help.",
                href: "https://docs.nuitee.com",
                external: true,
              },
            ].map((item) => {
              const inner = (
                <>
                  <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-nc-50 text-nc-700">
                    <item.icon className="h-4.5 w-4.5" />
                  </span>
                  <h3 className="mt-3.5 text-[14.5px] font-semibold text-ink-900">
                    {item.title}
                  </h3>
                  <p className="mt-1 text-[13px] leading-relaxed text-ink-500">
                    {item.desc}
                  </p>
                </>
              );
              return item.external ? (
                <a
                  key={item.title}
                  href={item.href}
                  target="_blank"
                  rel="noreferrer"
                  className="nc-card p-5 transition hover:-translate-y-0.5 hover:border-nc-200 hover:shadow-lg hover:shadow-ink-900/5"
                >
                  {inner}
                </a>
              ) : (
                <Link
                  key={item.title}
                  href={item.href}
                  className="nc-card p-5 transition hover:-translate-y-0.5 hover:border-nc-200 hover:shadow-lg hover:shadow-ink-900/5"
                >
                  {inner}
                </Link>
              );
            })}
          </div>
        </div>
      </section>
    </>
  );
}

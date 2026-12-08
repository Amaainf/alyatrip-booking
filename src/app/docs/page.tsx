import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, BookOpen, KeyRound, ShieldCheck, Zap } from "lucide-react";
import { BASE_URL, endpoints, groups } from "@/lib/catalog";
import DocsSidebarShell from "@/components/DocsSidebarShell";
import MethodBadge from "@/components/MethodBadge";
import HighlightedCode from "@/components/HighlightedCode";

export const metadata: Metadata = {
  title: "API Reference",
  description:
    "Full Nuitee Connect API reference — search, booking, hotel data, flights, experiences, vouchers, loyalty, analytics and more.",
};

const AUTH_CURL = `curl -X GET "https://api.liteapi.travel/v3.0/data/hotels?countryCode=IT&cityName=Rome" \\
  -H "X-API-Key: YOUR_API_KEY"`;

export default function DocsOverview() {
  return (
    <div className="mx-auto flex max-w-[1400px] gap-8 px-4 py-8 sm:px-6">
      <aside className="sticky top-24 hidden h-[calc(100vh-8rem)] w-[268px] shrink-0 overflow-y-auto pb-10 lg:block">
        <DocsSidebarShell />
      </aside>

      <div className="min-w-0 flex-1 pb-16">
        <header className="border-b border-ink-200 pb-8">
          <span className="inline-flex items-center gap-2 rounded-full border border-nc-200 bg-nc-50 px-3 py-1 text-[11.5px] font-medium text-nc-700">
            <span className="h-1.5 w-1.5 rounded-full bg-nc-500" />
            Nuitee Connect v3
          </span>
          <h1 className="mt-4 text-[36px] leading-tight font-bold tracking-tight text-ink-950">
            API Reference
          </h1>
          <p className="mt-3 max-w-2xl text-[16px] leading-relaxed text-ink-500">
            Every Nuitee Connect endpoint, generated from the official OpenAPI
            3.0 specifications. Open any page to fill in the parameters and
            send a live request straight from your browser.
          </p>

          <div className="mt-6 flex flex-wrap gap-6">
            {[
              { label: "Endpoints", value: endpoints.length },
              { label: "API groups", value: groups.length },
              { label: "Base URL", value: "v3.0" },
            ].map((s) => (
              <div key={s.label}>
                <div className="text-[22px] font-bold text-ink-900">{s.value}</div>
                <div className="text-[12.5px] text-ink-500">{s.label}</div>
              </div>
            ))}
          </div>

          {/* What you get */}
          <div className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {[
              {
                title: "Hotels",
                desc: "Content, live rates, and booking for millions of properties worldwide.",
                href: "/docs/hotel-data",
                tone: "bg-nc-900",
              },
              {
                title: "Flights",
                desc: "Search, verify, prebook, and book across GDS, NDC, and LCC inventory.",
                href: "/docs/flights",
                tone: "bg-nc-700",
              },
              {
                title: "Experiences",
                desc: "Tours and activities on the same API — coming soon to your account.",
                href: "/docs/experiences",
                tone: "bg-nc-500",
              },
              {
                title: "Payments",
                desc: "Built-in payment paths so you confirm bookings without custom orchestration.",
                href: "/guides/payments",
                tone: "bg-nc-800",
              },
            ].map((t) => (
              <Link
                key={t.title}
                href={t.href}
                className="group rounded-xl border border-ink-200 bg-white p-4 transition hover:-translate-y-0.5 hover:border-nc-200 hover:shadow-lg hover:shadow-ink-900/5"
              >
                <span
                  className={`flex h-8 w-8 items-center justify-center rounded-lg ${t.tone} text-white`}
                >
                  <BookOpen className="h-4 w-4" />
                </span>
                <h3 className="mt-3 text-[14px] font-semibold text-ink-900">
                  {t.title}
                </h3>
                <p className="mt-1 text-[12.5px] leading-relaxed text-ink-500">
                  {t.desc}
                </p>
              </Link>
            ))}
          </div>

          <div className="mt-7 flex flex-wrap gap-3">
            <Link
              href="/docs/concepts"
              className="inline-flex items-center gap-1.5 rounded-lg bg-nc-900 px-4 py-2.5 text-[13.5px] font-medium text-white transition hover:bg-nc-800"
            >
              Core concepts — auth, rate limits, errors
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
            <Link
              href="/docs/booking"
              className="inline-flex items-center gap-1.5 rounded-lg border border-ink-300 bg-white px-4 py-2.5 text-[13.5px] font-medium text-ink-700 transition hover:bg-ink-50"
            >
              Booking workflow
            </Link>
          </div>
        </header>

        {/* Authentication */}
        <section className="mt-10">
          <div className="flex items-center gap-2">
            <KeyRound className="h-4.5 w-4.5 text-nc-600" />
            <h2 className="text-[20px] font-semibold tracking-tight text-ink-900">
              Authentication
            </h2>
          </div>
          <p className="mt-2 max-w-2xl text-[14.5px] leading-relaxed text-ink-500">
            Every request must include your API key in the{" "}
            <code className="rounded bg-ink-100 px-1.5 py-0.5 font-mono text-[12.5px] text-nc-800">
              X-API-Key
            </code>{" "}
            header. Keys are found in the Nuitee Connect dashboard. Sandbox keys
            start with{" "}
            <code className="rounded bg-ink-100 px-1.5 py-0.5 font-mono text-[12.5px] text-ink-700">
              sand_
            </code>{" "}
            and mirror production behaviour.
          </p>

          <div className="mt-5">
            <HighlightedCode code={AUTH_CURL} lang="bash" label="cURL" />
          </div>

          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <div className="flex gap-3 rounded-xl border border-ink-200 bg-ink-50/50 p-4">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-nc-600" />
              <div>
                <h3 className="text-[13.5px] font-semibold text-ink-900">
                  Keep the key secret
                </h3>
                <p className="mt-1 text-[13px] leading-relaxed text-ink-500">
                  Never commit keys to a repository or ship them in client-side
                  code. Proxy API calls through your own backend.
                </p>
              </div>
            </div>
            <div className="flex gap-3 rounded-xl border border-ink-200 bg-ink-50/50 p-4">
              <Zap className="mt-0.5 h-4 w-4 shrink-0 text-nc-600" />
              <div>
                <h3 className="text-[13.5px] font-semibold text-ink-900">
                  Base URL
                </h3>
                <p className="mt-1 font-mono text-[12.5px] text-ink-600">
                  {BASE_URL}
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* API groups */}
        <section className="mt-12">
          <h2 className="text-[20px] font-semibold tracking-tight text-ink-900">
            Browse by API
          </h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            {groups.map((g) => {
              const eps = endpoints.filter((e) => e.groupSlug === g.slug);
              return (
                <div key={g.slug} className="nc-card overflow-hidden">
                  <div className="border-b border-ink-100 px-5 py-4">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <h3 className="text-[15.5px] font-semibold text-ink-900">
                          {g.title}
                        </h3>
                        <p className="mt-1 text-[13px] leading-relaxed text-ink-500">
                          {g.desc}
                        </p>
                      </div>
                      <span className="shrink-0 rounded-md bg-ink-100 px-2 py-0.5 font-mono text-[11px] text-ink-500">
                        {eps.length}
                      </span>
                    </div>
                  </div>
                  <ul className="divide-y divide-ink-100">
                    {eps.slice(0, 6).map((e) => (
                      <li key={e.id}>
                        <Link
                          href={`/docs/${e.id}`}
                          className="flex items-center gap-2.5 px-5 py-2.5 transition hover:bg-nc-50/50"
                        >
                          <MethodBadge method={e.method} size="xs" />
                          <span className="min-w-0 flex-1 truncate text-[13px] text-ink-700">
                            {e.name}
                          </span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                  {eps.length > 6 ? (
                    <Link
                      href={`/docs/${g.slug}`}
                      className="flex items-center gap-1 border-t border-ink-100 px-5 py-3 text-[12.5px] font-medium text-nc-700 transition hover:bg-nc-50/50"
                    >
                      View all {eps.length} endpoints
                      <ArrowRight className="h-3 w-3" />
                    </Link>
                  ) : null}
                </div>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
}

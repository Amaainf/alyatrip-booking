import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, BookOpen, Building2, Plane, Utensils, Wallet } from "lucide-react";
import { docIndex, loadAllPages, TOTAL_DOC_PAGES } from "@/lib/docs-data";
import OfficialSidebar from "@/components/OfficialSidebar";
import DocContent from "@/components/DocContent";

export const metadata: Metadata = {
  title: "Documentation",
  description:
    "The complete Nuitee Connect documentation — guides, API reference, SDKs, GraphQL, whitelabel, MCP and security.",
};

const TILES = [
  {
    title: "Hotels",
    desc: "Content, live rates, and booking for millions of properties worldwide.",
    href: "/doc/api-reference-api-hotel-data",
    tone: "bg-nc-900",
    icon: Building2,
  },
  {
    title: "Flights",
    desc: "Search, verify, prebook, and book across GDS, NDC, and LCC inventory.",
    href: "/doc/api-reference-api-flights",
    tone: "bg-nc-700",
    icon: Plane,
  },
  {
    title: "Experiences",
    desc: "Tours and activities on the same API — coming soon to your account.",
    href: "/doc/api-reference-api-experiences",
    tone: "bg-nc-500",
    icon: Utensils,
  },
  {
    title: "Payments",
    desc: "Built-in payment paths so you confirm bookings without custom orchestration.",
    href: "/doc/guides-build-with-nuitee-connect",
    tone: "bg-nc-800",
    icon: Wallet,
  },
];

export default async function DocIndexPage() {
  const allPages = await loadAllPages();
  const sections = await Promise.all(
    docIndex.map(async (s) => ({
      id: s.id,
      label: s.label,
      pages: allPages.filter((p) => p.group === s.label),
    })),
  );

  const overview = allPages.find((p) => p.slug === "reference__overview");

  return (
    <div className="mx-auto flex max-w-[1500px] gap-6 px-4 sm:px-6">
      <aside className="sticky top-16 hidden h-[calc(100vh-4rem)] w-[290px] shrink-0 overflow-y-auto border-r border-ink-200 py-6 pr-3 lg:block">
        <OfficialSidebar sections={sections} />
      </aside>

      <div className="min-w-0 flex-1 px-2 py-8 lg:px-6">
        <article className="max-w-3xl">
          <span className="inline-flex items-center gap-2 rounded-full border border-nc-200 bg-nc-50 px-3 py-1 text-[11.5px] font-medium text-nc-700">
            <BookOpen className="h-3 w-3" />
            {TOTAL_DOC_PAGES} pages · {docIndex.length} sections
          </span>

          <h1 className="mt-5 text-[34px] leading-tight font-bold tracking-tight text-ink-950">
            Nuitee Connect documentation
          </h1>
          <p className="mt-3 text-[16px] leading-relaxed text-ink-500">
            The complete documentation, mirrored from the official source —
            guides, API reference, SDKs, GraphQL, whitelabel, MCP servers and
            security, with every illustration and video intact.
          </p>

          {/* Tiles */}
          <div className="mt-8 grid gap-3 sm:grid-cols-2">
            {TILES.map((t) => (
              <Link
                key={t.title}
                href={t.href}
                className="group rounded-xl border border-ink-200 bg-white p-4 transition hover:-translate-y-0.5 hover:border-nc-200 hover:shadow-lg hover:shadow-ink-900/5"
              >
                <span
                  className={`flex h-8 w-8 items-center justify-center rounded-lg ${t.tone} text-white`}
                >
                  <t.icon className="h-4 w-4" />
                </span>
                <h2 className="mt-3 text-[14.5px] font-semibold text-ink-900">
                  {t.title}
                </h2>
                <p className="mt-1 text-[12.5px] leading-relaxed text-ink-500">
                  {t.desc}
                </p>
              </Link>
            ))}
          </div>

          {/* Overview with the original flow + video */}
          {overview ? (
            <div className="mt-12">
              <DocContent
                content={overview.body}
                media={overview.media}
                slug={overview.slug}
              />
            </div>
          ) : null}

          {/* Section index */}
          <div className="mt-12 border-t border-ink-200 pt-8">
            <h2 className="text-[20px] font-bold tracking-tight text-ink-900">
              Browse by section
            </h2>
            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              {docIndex.map((s) => (
                <div key={s.id} className="nc-card p-5">
                  <div className="flex items-baseline justify-between gap-3">
                    <h3 className="text-[14px] font-semibold text-ink-900">
                      {s.label}
                    </h3>
                    <span className="shrink-0 rounded bg-ink-100 px-1.5 py-0.5 font-mono text-[10.5px] text-ink-500">
                      {s.count}
                    </span>
                  </div>
                  <ul className="mt-2.5 flex flex-col gap-1">
                    {sections
                      .find((x) => x.id === s.id)
                      ?.pages.slice(0, 5)
                      .map((p) => (
                        <li key={p.slug}>
                          <Link
                            href={`/doc/${p.slug}`}
                            className="group flex items-center gap-1.5 text-[12.5px] text-ink-500 transition hover:text-nc-700"
                          >
                            <span className="truncate">{p.title}</span>
                            <ArrowRight className="h-3 w-3 shrink-0 opacity-0 transition group-hover:opacity-100" />
                          </Link>
                        </li>
                      ))}
                    {s.count > 5 ? (
                      <li className="mt-1 text-[11.5px] text-ink-400">
                        + {s.count - 5} more
                      </li>
                    ) : null}
                  </ul>
                </div>
              ))}
            </div>
          </div>
        </article>
      </div>
    </div>
  );
}

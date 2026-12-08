import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight, ExternalLink } from "lucide-react";
import { loadAllPages, findPage } from "@/lib/docs-data";
import { docIndex } from "@/lib/docs-data";
import DocContent from "@/components/DocContent";
import OfficialSidebar from "@/components/OfficialSidebar";
import DocToc from "@/components/DocToc";

export async function generateStaticParams() {
  const pages = await loadAllPages();
  return pages.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({
  params,
}: PageProps<"/doc/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const found = await findPage(slug);
  if (!found) return { title: "Page not found" };
  return {
    title: found.page.title,
    description: found.page.body.slice(0, 160).replace(/\s+/g, " ").trim(),
  };
}

export default async function DocPage({ params }: PageProps<"/doc/[slug]">) {
  const { slug } = await params;
  const found = await findPage(slug);
  if (!found) notFound();

  const { page, section } = found;
  const allPages = await loadAllPages();
  const idx = allPages.findIndex((p) => p.slug === page.slug);
  const prev = idx > 0 ? allPages[idx - 1] : undefined;
  const next = idx < allPages.length - 1 ? allPages[idx + 1] : undefined;

  const sections = await Promise.all(
    docIndex.map(async (s) => {
      const pages = allPages.filter((p) => p.group === s.label);
      return { id: s.id, label: s.label, pages };
    }),
  );

  return (
    <div className="mx-auto flex max-w-[1500px] gap-6 px-4 sm:px-6">
      <aside className="sticky top-16 hidden h-[calc(100vh-4rem)] w-[290px] shrink-0 overflow-y-auto border-r border-ink-200 py-6 pr-3 lg:block">
        <OfficialSidebar sections={sections} activeSlug={page.slug} />
      </aside>

      <div className="min-w-0 flex-1">
        <div className="flex gap-10 px-2 py-8 lg:px-6">
          <article className="min-w-0 flex-1">
            <nav className="flex flex-wrap items-center gap-1.5 text-[12.5px] text-ink-400">
              <Link href="/docs" className="transition hover:text-ink-700">
                Documentation
              </Link>
              <span className="text-ink-300">/</span>
              <span className="text-ink-500">{section.label}</span>
            </nav>

            <DocContent content={page.body} media={page.media} slug={page.slug} />

            <div className="mt-12 flex items-center justify-between border-t border-ink-200 pt-6">
              {prev ? (
                <Link
                  href={`/doc/${prev.slug}`}
                  className="group flex items-center gap-2 text-[13px] text-ink-500 transition hover:text-nc-700"
                >
                  <ArrowLeft className="h-3.5 w-3.5 shrink-0" />
                  <span className="max-w-[240px] truncate">{prev.title}</span>
                </Link>
              ) : (
                <span />
              )}
              {next ? (
                <Link
                  href={`/doc/${next.slug}`}
                  className="group flex items-center gap-2 text-[13px] text-ink-500 transition hover:text-nc-700"
                >
                  <span className="max-w-[240px] truncate">{next.title}</span>
                  <ArrowRight className="h-3.5 w-3.5 shrink-0" />
                </Link>
              ) : (
                <span />
              )}
            </div>

            <div className="mt-8 rounded-xl border border-ink-200 bg-ink-50/50 p-5">
              <h3 className="text-[13.5px] font-semibold text-ink-900">
                Source
              </h3>
              <p className="mt-1.5 text-[13px] leading-relaxed text-ink-500">
                This page mirrors the official Nuitee Connect documentation.
              </p>
              <a
                href={page.url}
                target="_blank"
                rel="noreferrer"
                className="mt-3 inline-flex items-center gap-1.5 text-[12.5px] font-medium text-nc-700 hover:underline"
              >
                View on docs.nuitee.com
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            </div>
          </article>

          <DocToc headings={page.headings} />
        </div>
      </div>
    </div>
  );
}

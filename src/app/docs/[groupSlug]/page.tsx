import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import {
  BASE_URL,
  endpointsByGroup,
  groupBySlug,
  groups,
} from "@/lib/catalog";
import DocsSidebarShell from "@/components/DocsSidebarShell";
import MethodBadge from "@/components/MethodBadge";

export function generateStaticParams() {
  return groups.map((g) => ({ groupSlug: g.slug }));
}

export async function generateMetadata({
  params,
}: PageProps<"/docs/[groupSlug]">): Promise<Metadata> {
  const { groupSlug } = await params;
  const group = groupBySlug(groupSlug);
  if (!group) return { title: "API group not found" };
  return {
    title: group.title,
    description: group.desc,
  };
}

export default async function GroupPage({
  params,
}: PageProps<"/docs/[groupSlug]">) {
  const { groupSlug } = await params;
  const group = groupBySlug(groupSlug);
  if (!group) notFound();

  const items = endpointsByGroup(group.slug);

  return (
    <div className="mx-auto flex max-w-[1400px] gap-8 px-4 py-8 sm:px-6">
      <aside className="sticky top-24 hidden h-[calc(100vh-8rem)] w-[268px] shrink-0 overflow-y-auto pb-10 lg:block">
        <DocsSidebarShell />
      </aside>

      <div className="min-w-0 flex-1 pb-16">
        <nav className="flex items-center gap-1.5 text-[12.5px] text-ink-400">
          <Link href="/docs" className="transition hover:text-ink-700">
            API Reference
          </Link>
          <ArrowRight className="h-3 w-3" />
          <span className="text-ink-600">{group.title}</span>
        </nav>

        <header className="mt-5 border-b border-ink-200 pb-8">
          <h1 className="text-[32px] leading-tight font-bold tracking-tight text-ink-950">
            {group.title}
          </h1>
          <p className="mt-3 max-w-2xl text-[15.5px] leading-relaxed text-ink-500">
            {group.desc}
          </p>
          <div className="mt-5 flex flex-wrap gap-3">
            <a
              href={`/specs/${group.spec}`}
              download
              className="inline-flex items-center gap-1.5 rounded-lg border border-ink-300 bg-white px-3.5 py-2 text-[13px] font-medium text-ink-700 transition hover:bg-ink-50"
            >
              Download OpenAPI spec
            </a>
            <span className="inline-flex items-center rounded-lg bg-ink-100 px-3.5 py-2 font-mono text-[12px] text-ink-600">
              {BASE_URL}
            </span>
          </div>
        </header>

        <div className="mt-8 overflow-hidden rounded-xl border border-ink-200 bg-white">
          <ul className="divide-y divide-ink-100">
            {items.map((e) => (
              <li key={e.id}>
                <Link
                  href={`/docs/${e.id}`}
                  className="group flex flex-wrap items-center gap-3 px-5 py-4 transition hover:bg-nc-50/40"
                >
                  <MethodBadge method={e.method} />
                  <span className="min-w-0 flex-1">
                    <span className="block text-[14.5px] font-medium text-ink-900">
                      {e.name}
                    </span>
                    <span className="mt-0.5 block truncate font-mono text-[12px] text-ink-400">
                      {e.path}
                    </span>
                  </span>
                  {e.deprecated ? (
                    <span className="rounded bg-amber-50 px-2 py-0.5 text-[11px] font-medium text-amber-700">
                      Deprecated
                    </span>
                  ) : null}
                  <ArrowRight className="h-4 w-4 shrink-0 text-ink-300 transition group-hover:translate-x-0.5 group-hover:text-nc-600" />
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}

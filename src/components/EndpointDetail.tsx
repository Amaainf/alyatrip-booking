import Link from "next/link";
import { ArrowLeft, ChevronRight, ExternalLink } from "lucide-react";
import type { Endpoint } from "@/lib/types";
import MethodBadge from "./MethodBadge";
import EndpointExplorer from "./EndpointExplorer";
import HighlightedCode from "./HighlightedCode";
import DocsSidebarShell from "./DocsSidebarShell";
import Markdown from "./Markdown";
import InlineMarkdown from "./InlineMarkdown";

interface Props {
  endpoint: Endpoint;
  baseUrl: string;
  prev?: Endpoint;
  next?: Endpoint;
}

export default function EndpointDetail({ endpoint, baseUrl, prev, next }: Props) {
  const queryParams = endpoint.params.filter((p) => p.in === "query");
  const pathParams = endpoint.params.filter((p) => p.in === "path");
  const headerParams = endpoint.params.filter((p) => p.in === "header");

  return (
    <div className="mx-auto flex max-w-[1400px] gap-8 px-4 py-8 sm:px-6">
      <aside className="sticky top-24 hidden h-[calc(100vh-8rem)] w-[268px] shrink-0 overflow-y-auto pb-10 lg:block">
        <DocsSidebarShell activeId={endpoint.id} />
      </aside>

      <article className="min-w-0 flex-1 pb-16">
        <nav className="flex items-center gap-1.5 text-[12.5px] text-ink-400">
          <Link href="/docs" className="transition hover:text-ink-700">
            API Reference
          </Link>
          <ChevronRight className="h-3 w-3" />
          <Link
            href={`/docs/${endpoint.groupSlug}`}
            className="transition hover:text-ink-700"
          >
            {endpoint.group}
          </Link>
          <ChevronRight className="h-3 w-3" />
          <span className="truncate text-ink-600">{endpoint.name}</span>
        </nav>

        <header className="mt-5">
          <div className="flex flex-wrap items-center gap-3">
            <MethodBadge method={endpoint.method} />
            <code className="font-mono text-[14px] text-ink-600">
              {endpoint.path}
            </code>
            {endpoint.deprecated ? (
              <span className="rounded-md bg-amber-50 px-2 py-0.5 text-[11px] font-medium text-amber-700 ring-1 ring-amber-200 ring-inset">
                Deprecated
              </span>
            ) : null}
          </div>
          <h1 className="mt-3 text-[30px] leading-tight font-bold tracking-tight text-ink-950">
            {endpoint.name}
          </h1>
          {endpoint.description ? (
            <div className="mt-4 max-w-3xl">
              <Markdown content={endpoint.description} />
            </div>
          ) : null}
        </header>

        <div className="mt-8">
          <EndpointExplorer endpoint={endpoint} baseUrl={baseUrl} />
        </div>

        {/* Parameters */}
        {(queryParams.length > 0 || pathParams.length > 0 || headerParams.length > 0) && (
          <Section title="Parameters" count={endpoint.params.length}>
            {endpoint.params.map((p) => (
              <ParamRow key={p.name} param={p} />
            ))}
          </Section>
        )}

        {/* Request body */}
        {endpoint.body && endpoint.body.properties.length > 0 ? (
          <Section
            title="Request body"
            count={endpoint.body.properties.length}
            note={endpoint.body.contentType}
          >
            {endpoint.body.properties.map((p) => (
              <BodyRow key={p.name} prop={p} />
            ))}
          </Section>
        ) : null}

        {/* Responses */}
        {endpoint.responses.length > 0 ? (
          <Section title="Responses" count={endpoint.responses.length}>
            <div className="divide-y divide-ink-100">
              {endpoint.responses.map((r) => {
                const success = r.code.startsWith("2");
                const clientErr = r.code.startsWith("4");
                return (
                  <div key={r.code} className="flex gap-4 px-5 py-3">
                    <span
                      className={`h-fit shrink-0 rounded-md px-2 py-0.5 font-mono text-[12px] font-semibold ${
                        success
                          ? "bg-emerald-50 text-emerald-700"
                          : clientErr
                            ? "bg-amber-50 text-amber-700"
                            : "bg-ink-100 text-ink-600"
                      }`}
                    >
                      {r.code}
                    </span>
                    <p className="text-[13.5px] leading-relaxed text-ink-600">
                      {r.description || "—"}
                    </p>
                  </div>
                );
              })}
            </div>
          </Section>
        ) : null}

        {/* Examples */}
        {endpoint.examples.length > 0 ? (
          <Section title="Examples" count={endpoint.examples.length}>
            <div className="flex flex-col gap-4 p-5">
              {endpoint.examples.map((ex, i) => (
                <HighlightedCode
                  key={`${ex.lang}-${i}`}
                  code={ex.code}
                  lang={ex.lang}
                  label={ex.label}
                />
              ))}
            </div>
          </Section>
        ) : null}

        <div className="mt-10 flex items-center justify-between border-t border-ink-200 pt-6">
          {prev ? (
            <Link
              href={`/docs/${prev.id}`}
              className="group flex items-center gap-2 text-[13px] text-ink-500 transition hover:text-nc-700"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span className="max-w-[220px] truncate">{prev.name}</span>
            </Link>
          ) : (
            <span />
          )}
          {next ? (
            <Link
              href={`/docs/${next.id}`}
              className="group flex items-center gap-2 text-[13px] text-ink-500 transition hover:text-nc-700"
            >
              <span className="max-w-[220px] truncate">{next.name}</span>
              <ChevronRight className="h-3.5 w-3.5" />
            </Link>
          ) : (
            <span />
          )}
        </div>

        <div className="mt-8 rounded-xl border border-ink-200 bg-ink-50/50 p-5">
          <h3 className="text-[14px] font-semibold text-ink-900">
            Need the full spec?
          </h3>
          <p className="mt-1.5 text-[13.5px] leading-relaxed text-ink-500">
            This endpoint is part of the {endpoint.group} OpenAPI 3.0
            specification. Download it to generate a typed client or inspect the
            complete schema.
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            <a
              href={`/specs/${groupSpecFile(endpoint.groupSlug)}`}
              download
              className="inline-flex items-center gap-1.5 rounded-lg border border-ink-300 bg-white px-3 py-1.5 text-[12.5px] font-medium text-ink-700 transition hover:bg-ink-50"
            >
              Download spec
            </a>
            <a
              href="https://docs.nuitee.com"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-[12.5px] font-medium text-nc-700 transition hover:underline"
            >
              Official reference
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          </div>
        </div>
      </article>
    </div>
  );
}

function Section({
  title,
  count,
  note,
  children,
}: {
  title: string;
  count?: number;
  note?: string;
  children: React.ReactNode;
}) {
  return (
    <section className="mt-10">
      <div className="flex items-center gap-2">
        <h2 className="text-[18px] font-semibold tracking-tight text-ink-900">
          {title}
        </h2>
        {count != null ? (
          <span className="rounded bg-ink-100 px-1.5 py-0.5 font-mono text-[11px] text-ink-500">
            {count}
          </span>
        ) : null}
        {note ? (
          <span className="font-mono text-[11.5px] text-ink-400">{note}</span>
        ) : null}
      </div>
      <div className="mt-3 overflow-hidden rounded-xl border border-ink-200 bg-white">
        {children}
      </div>
    </section>
  );
}

function ParamRow({ param }: { param: Endpoint["params"][number] }) {
  return (
    <div className="border-b border-ink-100 px-5 py-4 last:border-b-0">
      <div className="flex flex-wrap items-center gap-2">
        <code className="font-mono text-[13.5px] font-semibold text-ink-900">
          {param.name}
        </code>
        <span className="rounded bg-ink-100 px-1.5 py-0.5 font-mono text-[10.5px] text-ink-500">
          {param.in}
        </span>
        <span className="rounded bg-nc-50 px-1.5 py-0.5 font-mono text-[10.5px] text-nc-700">
          {param.type}
        </span>
        {param.required ? (
          <span className="rounded bg-rose-50 px-1.5 py-0.5 text-[10.5px] font-medium text-rose-600">
            required
          </span>
        ) : null}
      </div>
      {param.description ? (
        <p className="mt-1.5 text-[13.5px] leading-relaxed text-ink-500">
          <InlineMarkdown content={param.description} />
        </p>
      ) : null}
      {param.enum ? (
        <div className="mt-2 flex flex-wrap gap-1.5">
          {param.enum.slice(0, 12).map((v) => (
            <code
              key={v}
              className="rounded bg-ink-50 px-1.5 py-0.5 font-mono text-[11px] text-ink-600 ring-1 ring-ink-200 ring-inset"
            >
              {v}
            </code>
          ))}
        </div>
      ) : null}
      {param.example != null ? (
        <p className="mt-2 font-mono text-[11.5px] text-ink-400">
          example: <span className="text-ink-600">{String(param.example)}</span>
        </p>
      ) : null}
    </div>
  );
}

function BodyRow({ prop }: { prop: Endpoint["body"] extends null ? never : NonNullable<Endpoint["body"]>["properties"][number] }) {
  return (
    <div className="border-b border-ink-100 px-5 py-4 last:border-b-0">
      <div className="flex flex-wrap items-center gap-2">
        <code className="font-mono text-[13.5px] font-semibold text-ink-900">
          {prop.name}
        </code>
        <span className="rounded bg-nc-50 px-1.5 py-0.5 font-mono text-[10.5px] text-nc-700">
          {prop.type}
        </span>
        {prop.required ? (
          <span className="rounded bg-rose-50 px-1.5 py-0.5 text-[10.5px] font-medium text-rose-600">
            required
          </span>
        ) : null}
      </div>
      {prop.description ? (
        <p className="mt-1.5 text-[13.5px] leading-relaxed text-ink-500">
          <InlineMarkdown content={prop.description} />
        </p>
      ) : null}
      {prop.enum ? (
        <div className="mt-2 flex flex-wrap gap-1.5">
          {prop.enum.slice(0, 12).map((v) => (
            <code
              key={v}
              className="rounded bg-ink-50 px-1.5 py-0.5 font-mono text-[11px] text-ink-600 ring-1 ring-ink-200 ring-inset"
            >
              {v}
            </code>
          ))}
        </div>
      ) : null}
    </div>
  );
}

const SPEC_FILES: Record<string, string> = {
  search: "api-search.json",
  booking: "api-booking.json",
  "hotel-data": "api-hotel-data.json",
  flights: "openapiflights.json",
  experiences: "api-experiences.json",
  vouchers: "api-vouchers.json",
  loyalty: "api-loyalty.json",
  analytics: "api-analytics.json",
  "price-index": "api-price-index.json",
  mapping: "api-mapping.json",
};

function groupSpecFile(slug: string): string {
  return SPEC_FILES[slug] ?? "api-search.json";
}

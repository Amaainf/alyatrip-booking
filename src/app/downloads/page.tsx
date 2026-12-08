import type { Metadata } from "next";
import {
  Download,
  FileJson,
  Package,
  Terminal,
  CheckCircle2,
} from "lucide-react";
import { groups, endpoints } from "@/lib/catalog";
import HighlightedCode from "@/components/HighlightedCode";

export const metadata: Metadata = {
  title: "Download",
  description:
    "Download the Nuitee Connect Postman collection and the OpenAPI 3.0 specifications for every API group.",
};

const POSTMAN_URL = "/specs/nuitee-connect-v3.postman_collection.json";

const POSTMAN_STEPS = [
  {
    n: "01",
    title: "Download the collection",
    body: "Grab the Postman collection for Nuitee Connect v3 — every endpoint, grouped by API and ready to run.",
  },
  {
    n: "02",
    title: "Import into Postman",
    body: "In Postman, choose Import → select the downloaded .json file, or drag the file straight onto the window.",
  },
  {
    n: "03",
    title: "Set your API key",
    body: "The collection reads {{apiKey}} from the environment. Create an environment and set your sandbox key as the variable.",
  },
  {
    n: "04",
    title: "Send a request",
    body: "Pick any request, hit Send, and inspect the live response from api.liteapi.travel.",
  },
];

const POSTMAN_ENV = `{
  "id": "nuitee-connect-sandbox",
  "name": "Nuitee Connect — Sandbox",
  "values": [
    {
      "key": "apiKey",
      "value": "sand_123456-abc-def",
      "type": "default",
      "enabled": true
    }
  ]
}`;

const GENERATE_CLIENT = `# Generate a typed TypeScript client from the Search API spec
npx @openapitools/openapi-generator-cli generate \\
  -i http://localhost:3000/specs/api-search.json \\
  -g typescript-fetch \\
  -o ./src/generated/nuitee`;

export default function DownloadsPage() {
  return (
    <div className="mx-auto max-w-[1100px] px-4 py-12 sm:px-6 sm:py-16">
      <header className="max-w-2xl">
        <span className="inline-flex items-center gap-2 rounded-full border border-nc-200 bg-nc-50 px-3 py-1 text-[11.5px] font-medium text-nc-700">
          <Download className="h-3 w-3" />
          Downloads
        </span>
        <h1 className="mt-4 text-[36px] leading-tight font-bold tracking-tight text-ink-950">
          Download and start making calls
        </h1>
        <p className="mt-3 text-[16px] leading-relaxed text-ink-500">
          Everything you need to query Nuitee Connect from your local machine:
          a ready-to-use Postman collection and the OpenAPI 3.0 specifications
          for every API group.
        </p>
      </header>

      {/* Postman */}
      <section className="mt-12">
        <div className="grid gap-8 lg:grid-cols-[1fr_1.15fr] lg:gap-12">
          <div>
            <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-orange-500 to-orange-700 text-white">
              <Package className="h-5 w-5" />
            </span>
            <h2 className="mt-4 text-[24px] font-bold tracking-tight text-ink-900">
              Postman collection
            </h2>
            <p className="mt-2.5 text-[15px] leading-relaxed text-ink-500">
              Download a ready-to-use Postman collection to start making API
              calls from your local machine. It contains every endpoint in
              Nuitee Connect v3, grouped by API.
            </p>

            <div className="mt-5 flex flex-wrap gap-3">
              <a
                href={POSTMAN_URL}
                download="nuitee-connect-v3.postman_collection.json"
                className="inline-flex items-center gap-2 rounded-lg bg-nc-900 px-4 py-2.5 text-[13.5px] font-medium text-white transition hover:bg-nc-800"
              >
                <Download className="h-4 w-4" />
                Download collection
              </a>
              <a
                href="https://www.postman.com"
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 rounded-lg border border-ink-300 bg-white px-4 py-2.5 text-[13.5px] font-medium text-ink-700 transition hover:bg-ink-50"
              >
                Open Postman
              </a>
            </div>

            <p className="mt-4 font-mono text-[11.5px] text-ink-400">
              nuitee-connect-v3.postman_collection.json · v2.1.0 schema
            </p>

            <ol className="mt-7 flex flex-col gap-4">
              {POSTMAN_STEPS.map((s) => (
                <li key={s.n} className="flex gap-3.5">
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-nc-50 font-mono text-[11px] font-bold text-nc-700 ring-1 ring-nc-200 ring-inset">
                    {s.n}
                  </span>
                  <div>
                    <h3 className="text-[14px] font-semibold text-ink-900">
                      {s.title}
                    </h3>
                    <p className="mt-1 text-[13.5px] leading-relaxed text-ink-500">
                      {s.body}
                    </p>
                  </div>
                </li>
              ))}
            </ol>
          </div>

          <div className="flex flex-col gap-4">
            <div>
              <h3 className="mb-2.5 flex items-center gap-2 text-[13px] font-semibold text-ink-700">
                <Terminal className="h-3.5 w-3.5 text-ink-400" />
                Environment file
              </h3>
              <HighlightedCode
                code={POSTMAN_ENV}
                lang="json"
                label="postman_environment.json"
              />
            </div>
            <div className="rounded-xl border border-ink-200 bg-ink-50/60 p-5">
              <div className="flex items-start gap-3">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                <div>
                  <h3 className="text-[13.5px] font-semibold text-ink-900">
                    Sandbox keys work out of the box
                  </h3>
                  <p className="mt-1 text-[13px] leading-relaxed text-ink-500">
                    Sandbox keys are prefixed with{" "}
                    <code className="rounded bg-ink-100 px-1 py-0.5 font-mono text-[11.5px]">
                      sand_
                    </code>{" "}
                    and mirror production behaviour, so you can explore every
                    endpoint without a production contract.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* OpenAPI */}
      <section id="openapi" className="mt-20 scroll-mt-20 border-t border-ink-200 pt-12">
        <div className="max-w-2xl">
          <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-nc-500 to-nc-700 text-white">
            <FileJson className="h-5 w-5" />
          </span>
          <h2 className="mt-4 text-[24px] font-bold tracking-tight text-ink-900">
            OpenAPI specifications
          </h2>
          <p className="mt-2.5 text-[15px] leading-relaxed text-ink-500">
            OpenAPI 3.0 spec files to generate client libraries and explore
            endpoints. Download one per API group — each file is the exact
            specification the docs on this site are generated from.
          </p>
        </div>

        <div className="mt-7 overflow-hidden rounded-xl border border-ink-200 bg-white">
          <ul className="divide-y divide-ink-100">
            {groups.map((g) => {
              const n = endpoints.filter((e) => e.groupSlug === g.slug).length;
              return (
                <li key={g.slug}>
                  <div className="flex flex-wrap items-center gap-4 px-5 py-4">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-nc-50 text-nc-700">
                      <FileJson className="h-4 w-4" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-[14.5px] font-semibold text-ink-900">
                          {g.title}
                        </span>
                        <span className="rounded bg-ink-100 px-1.5 py-0.5 font-mono text-[10.5px] text-ink-500">
                          {n} endpoints
                        </span>
                      </div>
                      <code className="mt-0.5 block font-mono text-[12px] text-ink-400">
                        {g.spec}
                      </code>
                    </div>
                    <div className="flex shrink-0 gap-2">
                      <a
                        href={`/specs/${g.spec}`}
                        download={g.spec}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-ink-300 bg-white px-3 py-1.5 text-[12.5px] font-medium text-ink-700 transition hover:bg-ink-50"
                      >
                        <Download className="h-3.5 w-3.5" />
                        Download
                      </a>
                      <a
                        href={g.specUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center rounded-lg border border-ink-300 bg-white px-3 py-1.5 text-[12.5px] font-medium text-ink-700 transition hover:bg-ink-50"
                      >
                        Source
                      </a>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        </div>

        <div className="mt-8 grid gap-6 lg:grid-cols-2">
          <div>
            <h3 className="mb-2.5 text-[13px] font-semibold text-ink-700">
              Generate a typed client
            </h3>
            <HighlightedCode code={GENERATE_CLIENT} lang="bash" label="Terminal" />
          </div>
          <div className="rounded-xl border border-ink-200 bg-ink-50/60 p-5">
            <h3 className="text-[13.5px] font-semibold text-ink-900">
              How the docs are built
            </h3>
            <p className="mt-2 text-[13.5px] leading-relaxed text-ink-500">
              Every endpoint page on this site is parsed from these
              specifications — paths, methods, parameters, request bodies and
              response codes. The docs can never drift from the spec, because
              they are generated from it.
            </p>
            <p className="mt-3 font-mono text-[12px] text-ink-400">
              {groups.length} specs · {endpoints.length} endpoints
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}

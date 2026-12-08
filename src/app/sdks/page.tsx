import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  Code2,
  Copy,
  ExternalLink,
  Package,
  Terminal,
} from "lucide-react";
import HighlightedCode from "@/components/HighlightedCode";

export const metadata: Metadata = {
  title: "SDKs",
  description:
    "Official Nuitee Connect SDKs for Node.js, Python, Go and Java — plus examples, the MCP server and the coding agent skill.",
};

interface Sdk {
  name: string;
  lang: string;
  install: string;
  repo: string;
  packageName: string;
  blurb: string;
}

const SDKS: Sdk[] = [
  {
    name: "Node.js",
    lang: "JavaScript",
    install: "npm install liteapi-node-sdk",
    repo: "https://github.com/liteapi-travel/nodejs-sdk",
    packageName: "liteapi-node-sdk",
    blurb:
      "Official Node.js bindings with full coverage of the static data, booking flow, vouchers, loyalty and analytics endpoints.",
  },
  {
    name: "Python",
    lang: "Python",
    install: "pip install liteapi-sdk",
    repo: "https://github.com/liteapi-travel/python-sdk",
    packageName: "liteapi-sdk",
    blurb:
      "Python SDK covering the search, prebook and book flow, plus static hotel data, vouchers, loyalty and analytics helpers.",
  },
  {
    name: "Go",
    lang: "Go",
    install: "go get github.com/liteapi-travel/go-sdk",
    repo: "https://github.com/liteapi-travel/go-sdk",
    packageName: "go-sdk",
    blurb:
      "Go SDK for static data, availability search, the prebook and book flow, and booking management.",
  },
  {
    name: "Java",
    lang: "Java",
    install: "implementation 'com.liteapi:liteapi-java-sdk'",
    repo: "https://github.com/liteapi-travel/java-sdk",
    packageName: "liteapi-java-sdk",
    blurb:
      "Java SDK available through Gradle and Maven, with the same static data, search and booking management surface.",
  },
];

const NODE_SAMPLE = `const liteApi = require('liteapi-node-sdk')(YOUR_API_KEY);

async function fetchRates() {
  try {
    const result = await liteApi.getFullRates({
      checkin: "2024-12-15",
      checkout: "2024-12-18",
      currency: "USD",
      guestNationality: "US",
      hotelIds: ["lp3803c", "lp1f982", "lp19b70"],
      occupancies: [{ rooms: 1, adults: 2, children: [2, 3] }],
    });

    console.log(result);
  } catch (error) {
    console.error('Error fetching rates:', error);
  }
}

fetchRates();`;

const PYTHON_SAMPLE = `from liteapi import LiteApi

api = LiteApi("your_api_key")

response = api.get_full_rates({
    "hotelIds": ["lp3803c", "lp1f982"],
    "checkin": "2024-12-15",
    "checkout": "2024-12-18",
    "occupancies": [{"adults": 2}],
    "currency": "USD",
    "guestNationality": "US",
})
print(response)`;

const EXTRAS = [
  {
    icon: Terminal,
    title: "Node.js examples",
    desc: "Runnable example apps for the booking flow.",
    href: "https://github.com/liteapi-travel/build-website-example",
  },
  {
    icon: Code2,
    title: "Python examples",
    desc: "End-to-end scenarios in Python.",
    href: "https://github.com/liteapi-travel/python-sdk-examples",
  },
  {
    icon: Package,
    title: "Go examples",
    desc: "Go sample projects and usage patterns.",
    href: "https://github.com/liteapi-travel/go-sdk-examples",
  },
  {
    icon: Code2,
    title: "MCP server",
    desc: "Model Context Protocol server for AI agents.",
    href: "https://github.com/liteapi-travel/mcp-server",
  },
];

export default function SdksPage() {
  return (
    <div className="mx-auto max-w-[1100px] px-4 py-12 sm:px-6 sm:py-16">
      <header className="max-w-2xl">
        <span className="inline-flex items-center gap-2 rounded-full border border-nc-200 bg-nc-50 px-3 py-1 text-[11.5px] font-medium text-nc-700">
          <Package className="h-3 w-3" />
          SDKs
        </span>
        <h1 className="mt-4 text-[36px] leading-tight font-bold tracking-tight text-ink-950">
          Software development kits
        </h1>
        <p className="mt-3 text-[16px] leading-relaxed text-ink-500">
          SDKs in popular programming languages, built for easy integration into
          your app. Install a package, pass your API key, and call search,
          prebook and book without hand-rolling every HTTP request.
        </p>
      </header>

      <section className="mt-10 grid gap-4 sm:grid-cols-3">
        {[
          {
            title: "Less boilerplate",
            body: "The SDK builds HTTP requests, parses responses and surfaces errors so you stay on product logic.",
          },
          {
            title: "Consistent calls",
            body: "Shared helpers keep auth and payload shape aligned across your team.",
          },
          {
            title: "Faster first call",
            body: "Install, pass an API key, hit rates — no need to memorize every endpoint on day one.",
          },
        ].map((f) => (
          <div key={f.title} className="nc-card p-5">
            <h2 className="text-[14.5px] font-semibold text-ink-900">
              {f.title}
            </h2>
            <p className="mt-1.5 text-[13.5px] leading-relaxed text-ink-500">
              {f.body}
            </p>
          </div>
        ))}
      </section>

      <section className="mt-14">
        <h2 className="text-[22px] font-bold tracking-tight text-ink-900">
          Available SDKs
        </h2>
        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          {SDKS.map((sdk) => (
            <div key={sdk.name} className="nc-card flex flex-col p-5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="text-[16px] font-semibold text-ink-900">
                    {sdk.name}
                  </h3>
                  <p className="mt-0.5 text-[12px] text-ink-400">{sdk.lang}</p>
                </div>
                <span className="rounded-md bg-ink-100 px-2 py-0.5 font-mono text-[11px] text-ink-500">
                  {sdk.packageName}
                </span>
              </div>

              <p className="mt-3 flex-1 text-[13.5px] leading-relaxed text-ink-500">
                {sdk.blurb}
              </p>

              <div className="mt-4 flex items-center gap-2 rounded-lg bg-ink-950 px-3 py-2">
                <code className="min-w-0 flex-1 truncate font-mono text-[12px] text-ink-100">
                  {sdk.install}
                </code>
                <button
                  type="button"
                  data-code={sdk.install}
                  className="nc-copy-btn shrink-0 rounded p-1 text-ink-400 transition hover:bg-white/10 hover:text-white"
                  aria-label={`Copy ${sdk.name} install command`}
                >
                  <Copy className="h-3.5 w-3.5" />
                </button>
              </div>

              <div className="mt-4 flex flex-wrap gap-2">
                <a
                  href={sdk.repo}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-lg border border-ink-300 bg-white px-3 py-1.5 text-[12.5px] font-medium text-ink-700 transition hover:bg-ink-50"
                >
                  Repository
                  <ExternalLink className="h-3 w-3 text-ink-400" />
                </a>
                <Link
                  href="/docs/search"
                  className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-[12.5px] font-medium text-nc-700 transition hover:underline"
                >
                  API reference
                  <ArrowRight className="h-3 w-3" />
                </Link>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="mt-16">
        <h2 className="text-[22px] font-bold tracking-tight text-ink-900">
          Usage
        </h2>
        <p className="mt-2 max-w-2xl text-[15px] leading-relaxed text-ink-500">
          Initialize the client with your API key — sandbox first — then call
          the helper for the endpoint you need.
        </p>

        <div className="mt-6 grid gap-5 lg:grid-cols-2">
          <div>
            <h3 className="mb-2.5 text-[13px] font-semibold text-ink-700">
              Node.js
            </h3>
            <HighlightedCode code={NODE_SAMPLE} lang="javascript" label="rates.js" />
          </div>
          <div>
            <h3 className="mb-2.5 text-[13px] font-semibold text-ink-700">
              Python
            </h3>
            <HighlightedCode code={PYTHON_SAMPLE} lang="python" label="rates.py" />
          </div>
        </div>
      </section>

      <section className="mt-16">
        <h2 className="text-[22px] font-bold tracking-tight text-ink-900">
          More from the GitHub organisation
        </h2>
        <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {EXTRAS.map((x) => (
            <a
              key={x.title}
              href={x.href}
              target="_blank"
              rel="noreferrer"
              className="group nc-card p-5 transition hover:-translate-y-0.5 hover:border-nc-200 hover:shadow-lg hover:shadow-ink-900/5"
            >
              <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-nc-50 text-nc-700">
                <x.icon className="h-4 w-4" />
              </span>
              <h3 className="mt-3.5 text-[14.5px] font-semibold text-ink-900">
                {x.title}
              </h3>
              <p className="mt-1 text-[13px] leading-relaxed text-ink-500">
                {x.desc}
              </p>
              <span className="mt-3 inline-flex items-center gap-1 text-[12.5px] font-medium text-nc-700">
                Open
                <ArrowRight className="h-3 w-3 transition-transform group-hover:translate-x-0.5" />
              </span>
            </a>
          ))}
        </div>
      </section>
    </div>
  );
}

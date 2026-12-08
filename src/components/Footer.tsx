import Link from "next/link";
import { TOTAL_ENDPOINTS, groups } from "@/lib/catalog";
import { TOTAL_DOC_PAGES } from "@/lib/docs-data";

export default function Footer() {
  return (
    <footer className="border-t border-ink-200 bg-ink-50/40">
      <div className="mx-auto max-w-[1400px] px-4 py-12 sm:px-6">
        <div className="grid gap-10 md:grid-cols-[1.4fr_1fr_1fr_1fr]">
          <div>
            <div className="flex items-center gap-2.5">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-nc-900 text-sm font-bold text-white">
                N
              </span>
              <span className="text-[15px] font-semibold tracking-tight text-ink-900">
                Nuitee Connect
              </span>
            </div>
            <p className="mt-3 max-w-xs text-sm leading-relaxed text-ink-500">
              Documentation, SDKs and integration guides for building with the
              Nuitee Connect hotel, flight and experience APIs.
            </p>
            <p className="mt-4 font-mono text-[11px] text-ink-400">
              {TOTAL_DOC_PAGES} doc pages · {TOTAL_ENDPOINTS} endpoints ·{" "}
              {groups.length} API groups
            </p>
          </div>

          <FooterCol
            title="Products"
            links={[
              { label: "Hotel API", href: "/docs/search" },
              { label: "Flights API", href: "/docs/flights" },
              { label: "Experiences API", href: "/docs/experiences" },
              { label: "Hotel content", href: "/guides/hotel-content" },
            ]}
          />
          <FooterCol
            title="Resources"
            links={[
              { label: "Documentation", href: "/doc" },
              { label: "API Reference", href: "/docs" },
              { label: "SDKs", href: "/sdks" },
              { label: "Download", href: "/downloads" },
              { label: "Code recipes", href: "/guides/recipes" },
            ]}
          />
          <FooterCol
            title="External"
            links={[
              { label: "Official docs", href: "https://docs.nuitee.com" },
              { label: "API status", href: "https://docs.nuitee.com" },
              { label: "Dashboard", href: "https://docs.nuitee.com" },
              { label: "Postman collection", href: "/downloads" },
            ]}
            external
          />
        </div>

        <div className="mt-10 flex flex-col gap-3 border-t border-ink-200 pt-6 text-[12px] text-ink-400 sm:flex-row sm:items-center sm:justify-between">
          <p>
            Built from the official Nuitee Connect OpenAPI 3.0 specifications.
          </p>
          <p className="font-mono">api.liteapi.travel/v3.0</p>
        </div>
      </div>
    </footer>
  );
}

function FooterCol({
  title,
  links,
  external,
}: {
  title: string;
  links: { label: string; href: string }[];
  external?: boolean;
}) {
  return (
    <div>
      <h3 className="text-[13px] font-semibold text-ink-900">{title}</h3>
      <ul className="mt-3 flex flex-col gap-2">
        {links.map((l) => (
          <li key={l.label}>
            {external ? (
              <a
                href={l.href}
                target="_blank"
                rel="noreferrer"
                className="text-sm text-ink-500 transition hover:text-nc-700"
              >
                {l.label}
              </a>
            ) : (
              <Link
                href={l.href}
                className="text-sm text-ink-500 transition hover:text-nc-700"
              >
                {l.label}
              </Link>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}

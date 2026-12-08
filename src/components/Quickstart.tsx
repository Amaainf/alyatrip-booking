import Link from "next/link";
import { ArrowRight, KeyRound, Search, ShieldCheck, Wallet } from "lucide-react";
import HighlightedCode from "./HighlightedCode";

const CURL = `curl -X GET "https://api.liteapi.travel/v3.0/data/hotels?countryCode=IT&cityName=Rome" \\
  -H "X-API-Key: YOUR_API_KEY"`;

const STEPS = [
  {
    n: "01",
    icon: KeyRound,
    title: "Get an API key",
    body: "Sign up on the Nuitee Connect dashboard and copy your sandbox key. Sandbox mirrors production, so you can build and verify before going live.",
    link: { href: "/docs", label: "Authentication" },
  },
  {
    n: "02",
    icon: Search,
    title: "Search for hotels",
    body: "List hotels in a destination, then request live rates for your dates and occupancy.",
    link: { href: "/docs/search", label: "Search API" },
  },
  {
    n: "03",
    icon: Wallet,
    title: "Prebook, then book",
    body: "Validate the selected rate with a prebook, then confirm the reservation with the returned prebookId.",
    link: { href: "/docs/booking", label: "Booking API" },
  },
  {
    n: "04",
    icon: ShieldCheck,
    title: "Handle payments & webhooks",
    body: "Charge the guest via your own payment provider, then subscribe to webhooks to track the booking lifecycle.",
    link: { href: "/guides/recipes", label: "Code recipes" },
  },
];

export default function Quickstart() {
  return (
    <section className="border-b border-ink-200 bg-ink-50/50">
      <div className="mx-auto max-w-[1100px] px-4 py-16 sm:px-6 sm:py-20">
        <div className="max-w-2xl">
          <h2 className="text-[28px] font-bold tracking-tight text-ink-950 sm:text-[32px]">
            From zero to a confirmed booking in three calls
          </h2>
          <p className="mt-3 text-[16px] leading-relaxed text-ink-500">
            The same workflow powers hotels and flights. Wire the sandbox key into
            your app, agent or chatbot — no supplier contracts required to start.
          </p>
        </div>

        <div className="mt-10 grid gap-8 lg:grid-cols-[1.1fr_1fr] lg:gap-12">
          <div className="flex flex-col gap-5">
            {STEPS.map((s) => (
              <div key={s.n} className="flex gap-4">
                <div className="flex flex-col items-center">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-nc-900 text-[12px] font-bold text-white">
                    {s.n}
                  </span>
                  <span className="mt-1 w-px flex-1 bg-ink-200" />
                </div>
                <div className="pb-2">
                  <div className="flex items-center gap-2">
                    <s.icon className="h-4 w-4 text-nc-600" />
                    <h3 className="text-[15px] font-semibold text-ink-900">
                      {s.title}
                    </h3>
                  </div>
                  <p className="mt-1.5 text-[14px] leading-relaxed text-ink-500">
                    {s.body}
                  </p>
                  <Link
                    href={s.link.href}
                    className="mt-2 inline-flex items-center gap-1 text-[13px] font-medium text-nc-700 hover:underline"
                  >
                    {s.link.label}
                    <ArrowRight className="h-3 w-3" />
                  </Link>
                </div>
              </div>
            ))}
          </div>

          <div className="lg:sticky lg:top-24 lg:self-start">
            <div className="mb-3 flex items-center gap-2 text-[13px] font-medium text-ink-600">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
              Your first request
            </div>
            <HighlightedCode code={CURL} lang="bash" label="cURL" />

            <div className="mt-4 rounded-xl border border-ink-200 bg-white p-5">
              <h4 className="text-[13px] font-semibold text-ink-900">
                Authentication
              </h4>
              <p className="mt-1.5 text-[13.5px] leading-relaxed text-ink-500">
                Every request carries your key in the{" "}
                <code className="rounded bg-ink-100 px-1.5 py-0.5 font-mono text-[12px] text-nc-800">
                  X-API-Key
                </code>{" "}
                header. Never expose it in client-side code — proxy requests
                through your own backend.
              </p>
              <Link
                href="/doc"
                className="mt-3 inline-flex items-center gap-1 text-[13px] font-medium text-nc-700 hover:underline"
              >
                Read the auth guide
                <ArrowRight className="h-3 w-3" />
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

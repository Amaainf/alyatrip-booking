import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Webhook, CheckCircle2, AlertTriangle } from "lucide-react";
import HighlightedCode from "@/components/HighlightedCode";

export const metadata: Metadata = {
  title: "Webhooks",
  description:
    "Subscribe to Nuitee Connect booking lifecycle webhooks — confirmation, amendment and cancellation events.",
};

const EVENTS = [
  {
    name: "booking.prebook",
    desc: "Triggered when a user selects a room and a prebook request is performed.",
    use: "Useful for testing, but generally far too noisy to be useful for production.",
    level: "debug",
  },
  {
    name: "booking.book",
    desc: "Triggered when a reservation is confirmed by the supplier.",
    use: "The event to listen to for confirmed bookings.",
    level: "success",
  },
  {
    name: "booking.cancel",
    desc: "Triggered when a booking is cancelled, with the refund outcome.",
    use: "Keep your booking records and guest notifications in sync.",
    level: "warn",
  },
];

const HANDLER = `import express from 'express';

const app = express();
app.use(express.json());

app.post('/webhooks/nuitee', (req, res) => {
  const event = req.body;

  switch (event.type) {
    case 'booking.book':
      console.log('Confirmed:', event.data.bookingId);
      break;
    case 'booking.cancel':
      console.log('Cancelled:', event.data.bookingId);
      break;
    default:
      break;
  }

  // Acknowledge quickly so the provider does not retry the delivery
  res.sendStatus(200);
});

app.listen(3000);`;

const SUBSCRIBE = `curl -X POST "https://api.liteapi.travel/v3.0/webhooks" \\
  -H "X-API-Key: YOUR_API_KEY" \\
  -H "Content-Type: application/json" \\
  -d '{
    "url": "https://your-app.com/webhooks/nuitee",
    "events": ["booking.book", "booking.cancel"]
  }'`;

export default function WebhooksPage() {
  return (
    <div className="mx-auto max-w-[1000px] px-4 py-12 sm:px-6 sm:py-16">
      <header className="max-w-2xl">
        <span className="inline-flex items-center gap-2 rounded-full border border-nc-200 bg-nc-50 px-3 py-1 text-[11.5px] font-medium text-nc-700">
          <Webhook className="h-3 w-3" />
          Webhooks
        </span>
        <h1 className="mt-4 text-[36px] leading-tight font-bold tracking-tight text-ink-950">
          Booking webhooks
        </h1>
        <p className="mt-3 text-[16px] leading-relaxed text-ink-500">
          Rather than polling the bookings endpoint, subscribe to events.
          Nuitee Connect pushes a payload to your URL whenever a booking moves
          through its lifecycle.
        </p>
      </header>

      <section className="mt-12">
        <h2 className="text-[22px] font-bold tracking-tight text-ink-900">
          Events
        </h2>
        <p className="mt-2 text-[15px] leading-relaxed text-ink-500">
          You can subscribe to multiple events on a single webhook endpoint. We
          recommend starting with the minimum set needed for your use case and
          expanding as needed.
        </p>

        <div className="mt-5 overflow-hidden rounded-xl border border-ink-200 bg-white">
          <ul className="divide-y divide-ink-100">
            {EVENTS.map((e) => (
              <li key={e.name} className="px-5 py-4">
                <div className="flex flex-wrap items-center gap-2">
                  <code className="font-mono text-[13.5px] font-semibold text-ink-900">
                    {e.name}
                  </code>
                  <span
                    className={`rounded px-1.5 py-0.5 text-[10.5px] font-medium ${
                      e.level === "success"
                        ? "bg-emerald-50 text-emerald-700"
                        : e.level === "warn"
                          ? "bg-amber-50 text-amber-700"
                          : "bg-ink-100 text-ink-500"
                    }`}
                  >
                    {e.level === "debug" ? "verbose" : e.level}
                  </span>
                </div>
                <p className="mt-1.5 text-[13.5px] leading-relaxed text-ink-600">
                  {e.desc}
                </p>
                <p className="mt-1 text-[13px] leading-relaxed text-ink-400">
                  {e.use}
                </p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="mt-12 grid gap-6 lg:grid-cols-2">
        <div>
          <h2 className="mb-2.5 text-[13px] font-semibold text-ink-700">
            Subscribe
          </h2>
          <HighlightedCode code={SUBSCRIBE} lang="bash" label="cURL" />
        </div>
        <div>
          <h2 className="mb-2.5 text-[13px] font-semibold text-ink-700">
            Handle the events
          </h2>
          <HighlightedCode code={HANDLER} lang="javascript" label="server.js" />
        </div>
      </section>

      <section className="mt-12 grid gap-4 sm:grid-cols-2">
        <div className="flex gap-3 rounded-xl border border-ink-200 bg-ink-50/50 p-5">
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
          <div>
            <h3 className="text-[13.5px] font-semibold text-ink-900">
              Acknowledge quickly
            </h3>
            <p className="mt-1 text-[13px] leading-relaxed text-ink-500">
              Return HTTP 200 as soon as you have the event. Process slow work
              asynchronously, otherwise the provider will retry the delivery.
            </p>
          </div>
        </div>
        <div className="flex gap-3 rounded-xl border border-ink-200 bg-ink-50/50 p-5">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
          <div>
            <h3 className="text-[13.5px] font-semibold text-ink-900">
              Expect retries
            </h3>
            <p className="mt-1 text-[13px] leading-relaxed text-ink-500">
              Deliveries are retried on failure. Make your handler idempotent —
              key on the booking ID so a repeated event is harmless.
            </p>
          </div>
        </div>
      </section>

      <div className="mt-10">
        <Link
          href="/guides/recipes"
          className="inline-flex items-center gap-1.5 text-[13.5px] font-medium text-nc-700 hover:underline"
        >
          Back to code recipes
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>
    </div>
  );
}

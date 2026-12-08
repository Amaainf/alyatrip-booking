import type { Metadata } from "next";
import { Clock, Mail, MapPin, Phone } from "lucide-react";

export const metadata: Metadata = {
  title: "Contact",
  description: "Get in touch with the AlyaTrip team.",
};

const CHANNELS = [
  {
    icon: Phone,
    label: "Call us",
    value: "+1 (234) 567 89 00",
    href: "tel:+12345678900",
  },
  {
    icon: Mail,
    label: "Email us",
    value: "islademare@email.com",
    href: "mailto:islademare@email.com",
  },
  {
    icon: MapPin,
    label: "Visit us",
    value: "Via Nazionale 22, Rome, Italy",
    href: null,
  },
  {
    icon: Clock,
    label: "Opening hours",
    value: "24/7, every day of the year",
    href: null,
  },
];

export default function ContactPage() {
  return (
    <div className="bk-section">
      <div className="max-w-3xl">
        <p className="bk-eyebrow">Contact</p>
        <h1 className="bk-heading mt-3">Talk to us</h1>
        <p className="bk-lede">
          Our team is here around the clock — before, during and after your
          trip.
        </p>
      </div>

      <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {CHANNELS.map((c) => {
          const inner = (
            <>
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-ink-950 text-gold-400">
                <c.icon className="h-4.5 w-4.5" />
              </span>
              <p className="mt-4 text-[11px] font-semibold tracking-[0.1em] text-ink-400 uppercase">
                {c.label}
              </p>
              <p className="mt-1.5 text-[14.5px] font-medium text-ink-900">
                {c.value}
              </p>
            </>
          );

          return c.href ? (
            <a
              key={c.label}
              href={c.href}
              className="bk-card block p-6 transition hover:-translate-y-0.5"
            >
              {inner}
            </a>
          ) : (
            <div key={c.label} className="bk-card p-6">
              {inner}
            </div>
          );
        })}
      </div>

      <div className="mt-12 rounded-2xl border border-ink-200 bg-white p-8">
        <h2 className="text-[19px] font-bold tracking-tight text-ink-950">
          Managing an existing booking?
        </h2>
        <p className="mt-2 max-w-xl text-[14.5px] leading-relaxed text-ink-500">
          Retrieve your reservation, check its status or request a change with
          its booking reference.
        </p>
      </div>
    </div>
  );
}

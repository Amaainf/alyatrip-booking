import type { Metadata } from "next";
import Link from "next/link";
import { CheckCircle2, ArrowRight } from "lucide-react";

export const metadata: Metadata = {
  title: "Booking confirmed",
  description: "Your reservation has been confirmed.",
};

export default async function ConfirmationPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const get = (k: string) => {
    const v = params[k];
    return typeof v === "string" ? v : undefined;
  };

  const prebookId = get("prebookId");
  const clientReference = get("clientReference");

  return (
    <div className="mx-auto max-w-[640px] px-4 py-16 text-center sm:px-6 sm:py-24">
      <span className="inline-flex h-14 w-14 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
        <CheckCircle2 className="h-7 w-7" />
      </span>

      <h1 className="mt-5 text-[28px] leading-tight font-bold tracking-tight text-ink-950">
        Payment received
      </h1>
      <p className="mt-3 text-[15px] leading-relaxed text-ink-500">
        The supplier is confirming your reservation. You will get the booking
        reference by email as soon as it is done.
      </p>

      {clientReference ? (
        <dl className="mt-8 rounded-xl border border-ink-200 bg-white p-5 text-left">
          <div className="flex justify-between gap-4 py-1.5">
            <dt className="text-[13px] text-ink-500">Client reference</dt>
            <dd className="font-mono text-[12px] text-ink-800">
              {clientReference}
            </dd>
          </div>
          {prebookId ? (
            <div className="flex justify-between gap-4 border-t border-ink-100 py-1.5">
              <dt className="text-[13px] text-ink-500">Prebook ID</dt>
              <dd className="font-mono text-[12px] text-ink-800">{prebookId}</dd>
            </div>
          ) : null}
        </dl>
      ) : null}

      <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
        <Link
          href="/booking"
          className="inline-flex items-center gap-2 rounded-lg bg-nc-900 px-5 py-2.5 text-[14px] font-medium text-white transition hover:bg-nc-800"
        >
          Back to search
          <ArrowRight className="h-4 w-4" />
        </Link>
        <a
          href="https://docs.alyatrip.com/doc"
          className="rounded-lg border border-ink-300 bg-white px-5 py-2.5 text-[14px] font-medium text-ink-700 transition hover:bg-ink-50"
        >
          API documentation
        </a>
      </div>
    </div>
  );
}

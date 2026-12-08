import Link from "next/link";
import { ArrowLeft, Search } from "lucide-react";

export default function NotFound() {
  return (
    <div className="mx-auto flex max-w-2xl flex-col items-center px-4 py-24 text-center sm:px-6">
      <span className="font-mono text-[13px] font-semibold tracking-widest text-nc-500">
        404
      </span>
      <h1 className="mt-4 text-[32px] font-bold tracking-tight text-ink-950">
        This page does not exist
      </h1>
      <p className="mt-3 text-[15.5px] leading-relaxed text-ink-500">
        The endpoint or guide you are looking for may have been moved or
        renamed. Use the search to find what you need.
      </p>
      <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
        <Link
          href="/"
          className="inline-flex items-center gap-2 rounded-lg bg-nc-900 px-4 py-2.5 text-[13.5px] font-medium text-white transition hover:bg-nc-800"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back home
        </Link>
        <Link
          href="/doc"
          className="inline-flex items-center gap-2 rounded-lg border border-ink-300 bg-white px-4 py-2.5 text-[13.5px] font-medium text-ink-700 transition hover:bg-ink-50"
        >
          <Search className="h-3.5 w-3.5" />
          Browse the API reference
        </Link>
      </div>
    </div>
  );
}

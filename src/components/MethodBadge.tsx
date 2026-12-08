import type { HttpMethod } from "@/lib/types";

const STYLES: Record<HttpMethod, string> = {
  GET: "bg-emerald-100 text-emerald-800 ring-emerald-200",
  POST: "bg-nc-100 text-nc-800 ring-nc-200",
  PUT: "bg-amber-100 text-amber-800 ring-amber-200",
  PATCH: "bg-sky-100 text-sky-800 ring-sky-200",
  DELETE: "bg-rose-100 text-rose-800 ring-rose-200",
};

export default function MethodBadge({
  method,
  size = "sm",
}: {
  method: HttpMethod;
  size?: "sm" | "xs";
}) {
  const pad = size === "xs" ? "px-1.5 py-0.5 text-[10px]" : "px-2 py-0.5 text-[11px]";
  return (
    <span
      className={`inline-flex shrink-0 items-center rounded font-mono font-semibold tracking-wide ring-1 ring-inset ${pad} ${STYLES[method]}`}
    >
      {method}
    </span>
  );
}

"use client";

import { useMemo, useState } from "react";
import { Play, RotateCcw, Loader2, AlertCircle, CheckCircle2 } from "lucide-react";
import type { Endpoint } from "@/lib/types";
import MethodBadge from "./MethodBadge";
import InlineMarkdown from "./InlineMarkdown";

interface FieldValue {
  value: string;
  enabled: boolean;
}

type FieldState = Record<string, FieldValue>;

interface ExplorerProps {
  endpoint: Endpoint;
  baseUrl: string;
}

export default function EndpointExplorer({ endpoint, baseUrl }: ExplorerProps) {
  const [fields, setFields] = useState<FieldState>(() => {
    const initial: FieldState = {};
    for (const p of endpoint.params) {
      initial[p.name] = {
        value: p.example != null ? String(p.example) : "",
        enabled: p.in === "path" || p.required,
      };
    }
    return initial;
  });

  const [body, setBody] = useState(() => buildInitialBody(endpoint));
  const [apiKey, setApiKey] = useState("");
  const [response, setResponse] = useState<{
    status: number;
    ok: boolean;
    data: string;
    ms: number;
  } | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const url = useMemo(() => {
    let path = endpoint.path;
    for (const p of endpoint.params) {
      if (p.in === "path") {
        path = path.replace(`{${p.name}}`, fields[p.name]?.value || `{${p.name}}`);
      }
    }
    const qs = endpoint.params
      .filter((p) => p.in === "query" && fields[p.name]?.enabled)
      .map((p) => `${encodeURIComponent(p.name)}=${encodeURIComponent(fields[p.name].value)}`)
      .join("&");
    return `${baseUrl}${path}${qs ? `?${qs}` : ""}`;
  }, [endpoint, fields, baseUrl]);

  const curl = useMemo(() => {
    const parts = [`curl -X ${endpoint.method} "${url}"`, `  -H "X-API-Key: YOUR_API_KEY"`];
    if (endpoint.body) {
      parts.push('  -H "Content-Type: application/json"');
      parts.push(`  -d '${body}'`);
    }
    return parts.join(" \\\n");
  }, [endpoint, url, body]);

  async function send() {
    setLoading(true);
    setError(null);
    setResponse(null);
    const started = performance.now();

    try {
      const headers: Record<string, string> = { "Content-Type": "application/json" };
      if (apiKey.trim()) headers["X-API-Key"] = apiKey.trim();

      let payload: string | undefined;
      if (endpoint.body) {
        payload = body.trim() ? body : "{}";
        JSON.parse(payload);
      }

      const res = await fetch(url, {
        method: endpoint.method,
        headers,
        body: payload,
      });
      const text = await res.text();
      const ms = Math.round(performance.now() - started);

      let formatted = text;
      try {
        formatted = JSON.stringify(JSON.parse(text), null, 2);
      } catch {
        /* not JSON */
      }
      setResponse({ status: res.status, ok: res.ok, data: formatted, ms });
    } catch (e) {
      setError(
        e instanceof Error
          ? e.message
          : "Network request failed. Check your connection or CORS settings.",
      );
      setResponse(null);
    } finally {
      setLoading(false);
    }
  }

  function reset() {
    const initial: FieldState = {};
    for (const p of endpoint.params) {
      initial[p.name] = {
        value: p.example != null ? String(p.example) : "",
        enabled: p.in === "path" || p.required,
      };
    }
    setFields(initial);
    setBody(buildInitialBody(endpoint));
    setResponse(null);
    setError(null);
  }

  const hasQueryOrPath = endpoint.params.some(
    (p) => p.in === "query" || p.in === "path",
  );

  return (
    <div className="overflow-hidden rounded-xl border border-ink-200 bg-white">
      <div className="flex flex-wrap items-center gap-2 border-b border-ink-200 bg-ink-50/60 px-4 py-3">
        <MethodBadge method={endpoint.method} />
        <code className="min-w-0 flex-1 truncate font-mono text-[12.5px] text-ink-700">
          {url.replace(baseUrl, "")}
        </code>
        <button
          type="button"
          onClick={reset}
          className="inline-flex items-center gap-1.5 rounded-lg border border-ink-300 bg-white px-2.5 py-1.5 text-[12px] font-medium text-ink-600 transition hover:bg-ink-50"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          Reset
        </button>
        <button
          type="button"
          onClick={send}
          disabled={loading}
          className="inline-flex items-center gap-1.5 rounded-lg bg-nc-900 px-3 py-1.5 text-[12px] font-medium text-white transition hover:bg-nc-800 disabled:opacity-60"
        >
          {loading ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : (
            <Play className="h-3.5 w-3.5" />
          )}
          {loading ? "Sending" : "Send request"}
        </button>
      </div>

      <div className="grid divide-y divide-ink-200 lg:grid-cols-2 lg:divide-x lg:divide-y-0">
        {/* Request */}
        <div className="p-4">
          <h4 className="text-[12px] font-semibold tracking-wide text-ink-500 uppercase">
            Request
          </h4>

          <label className="mt-3 block">
            <span className="flex items-center justify-between text-[12.5px] font-medium text-ink-700">
              API key
              <span className="text-[11px] font-normal text-ink-400">
                sent from your browser, never stored
              </span>
            </span>
            <input
              type="password"
              value={apiKey}
              onChange={(e) => setApiKey(e.target.value)}
              placeholder="sand_... or live key"
              className="mt-1.5 w-full rounded-lg border border-ink-200 bg-white px-3 py-2 font-mono text-[12.5px] text-ink-900 outline-none transition focus:border-nc-400 focus:ring-2 focus:ring-nc-100"
            />
          </label>

          {hasQueryOrPath ? (
            <div className="mt-4">
              <p className="text-[12.5px] font-medium text-ink-700">
                Parameters
              </p>
              <div className="mt-2 flex flex-col gap-2.5">
                {endpoint.params
                  .filter((p) => p.in === "query" || p.in === "path")
                  .map((p) => {
                    const f = fields[p.name] ?? { value: "", enabled: false };
                    return (
                      <div key={p.name} className="rounded-lg border border-ink-200 p-2.5">
                        <div className="flex items-center gap-2">
                          <label className="flex min-w-0 flex-1 items-center gap-1.5">
                            <span className="truncate font-mono text-[12.5px] font-medium text-ink-900">
                              {p.name}
                            </span>
                            {p.required ? (
                              <span className="shrink-0 rounded bg-rose-50 px-1 py-0.5 text-[10px] font-medium text-rose-600">
                                required
                              </span>
                            ) : null}
                          </label>
                          <span className="shrink-0 rounded bg-ink-100 px-1.5 py-0.5 font-mono text-[10px] text-ink-500">
                            {p.type}
                          </span>
                        </div>
                        <input
                          value={f.value}
                          onChange={(e) =>
                            setFields((s) => ({
                              ...s,
                              [p.name]: { ...f, value: e.target.value },
                            }))
                          }
                          placeholder={
                            p.example != null ? String(p.example) : "value"
                          }
                          className="mt-1.5 w-full rounded-md border border-ink-200 bg-white px-2.5 py-1.5 font-mono text-[12px] text-ink-900 outline-none transition focus:border-nc-400 focus:ring-2 focus:ring-nc-100"
                        />
                        {p.description ? (
                          <p className="mt-1 text-[11.5px] leading-relaxed text-ink-400">
                            <InlineMarkdown content={p.description} />
                          </p>
                        ) : null}
                      </div>
                    );
                  })}
              </div>
            </div>
          ) : null}

          {endpoint.body ? (
            <div className="mt-4">
              <p className="text-[12.5px] font-medium text-ink-700">
                Body{" "}
                <span className="font-mono text-[11px] font-normal text-ink-400">
                  {endpoint.body.contentType}
                </span>
              </p>
              <textarea
                value={body}
                onChange={(e) => setBody(e.target.value)}
                spellCheck={false}
                rows={Math.min(14, Math.max(6, body.split("\n").length + 1))}
                className="nc-scroll-thin mt-1.5 w-full resize-y rounded-lg border border-ink-200 bg-ink-950 px-3 py-2.5 font-mono text-[12px] leading-relaxed text-ink-100 outline-none transition focus:border-nc-400 focus:ring-2 focus:ring-nc-100"
              />
            </div>
          ) : null}

          <div className="mt-4">
            <p className="text-[12.5px] font-medium text-ink-700">cURL</p>
            <pre className="nc-scroll-thin mt-1.5 overflow-x-auto rounded-lg bg-ink-950 px-3 py-2.5 font-mono text-[11.5px] leading-relaxed whitespace-pre-wrap text-ink-100">
              {curl}
            </pre>
          </div>
        </div>

        {/* Response */}
        <div className="p-4">
          <h4 className="text-[12px] font-semibold tracking-wide text-ink-500 uppercase">
            Response
          </h4>

          {loading ? (
            <div className="mt-3 flex items-center gap-2 rounded-lg border border-ink-200 px-3 py-6 text-[13px] text-ink-500">
              <Loader2 className="h-4 w-4 animate-spin" />
              Sending request…
            </div>
          ) : error ? (
            <div className="mt-3 flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3 py-3 text-[13px] text-rose-700">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          ) : response ? (
            <>
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <span
                  className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-[12px] font-semibold ${
                    response.ok
                      ? "bg-emerald-50 text-emerald-700"
                      : "bg-rose-50 text-rose-700"
                  }`}
                >
                  {response.ok ? (
                    <CheckCircle2 className="h-3.5 w-3.5" />
                  ) : (
                    <AlertCircle className="h-3.5 w-3.5" />
                  )}
                  {response.status}
                </span>
                <span className="rounded-lg bg-ink-100 px-2.5 py-1 font-mono text-[11.5px] text-ink-600">
                  {response.ms} ms
                </span>
              </div>
              <pre className="nc-scroll-thin mt-2.5 max-h-[420px] overflow-auto rounded-lg bg-ink-950 px-3 py-2.5 font-mono text-[11.5px] leading-relaxed text-ink-100">
                {response.data}
              </pre>
            </>
          ) : (
            <div className="mt-3 rounded-lg border border-dashed border-ink-300 bg-ink-50/50 px-4 py-8 text-center">
              <p className="text-[13px] text-ink-500">
                Send a request to see the live response.
              </p>
              <p className="mt-1 text-[11.5px] text-ink-400">
                Requests go directly to api.liteapi.travel from your browser.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function buildInitialBody(endpoint: Endpoint): string {
  if (!endpoint.body) return "";
  if (endpoint.body.example) return JSON.stringify(endpoint.body.example, null, 2);

  const obj: Record<string, unknown> = {};
  for (const p of endpoint.body.properties) {
    if (p.example !== undefined && p.example !== null) {
      obj[p.name] = p.example;
      continue;
    }
    const type = p.type.toLowerCase();
    if (type.startsWith("array")) {
      obj[p.name] = [];
    } else if (type.startsWith("integer") || type.startsWith("number")) {
      obj[p.name] = 0;
    } else if (type.startsWith("boolean")) {
      obj[p.name] = false;
    } else if (type.startsWith("object")) {
      obj[p.name] = {};
    } else {
      obj[p.name] = "";
    }
  }
  return JSON.stringify(obj, null, 2);
}

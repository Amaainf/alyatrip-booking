import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import type { DocMedia } from "@/lib/docs";
import DocMediaView from "./DocMedia";
import DocBlock from "./DocBlock";
import { loadBlocks } from "@/lib/blocks-data";

interface Props {
  content: string;
  media: DocMedia[];
  slug?: string;
}

/**
 * Renders a documentation page body. Media placeholders ({{MEDIA:n}}) and
 * interactive block placeholders ({{BLOCK:n}}) are replaced by the matching
 * image, video or HTML illustration from the official docs.
 */
export default async function DocContent({ content, media, slug }: Props) {
  const blocks = splitMediaBlocks(content);
  const docBlocks = slug ? await loadBlocks(slug) : [];

  return (
    <div className="text-[15px] leading-[1.75] text-ink-600">
      {blocks.map((block, i) => {
        if (block.type === "media") {
          const m = media[block.index];
          if (!m) return null;
          return (
            <DocMediaView
              key={`m-${i}`}
              url={m.url}
              alt={m.alt}
              kind={m.kind}
              caption={m.alt || undefined}
            />
          );
        }
        if (block.type === "block") {
          const b = docBlocks[block.index];
          if (!b) return null;
          return <DocBlock key={`b-${i}`} block={b} />;
        }
        return (
          <div key={`t-${i}`}>
            <MarkdownBlock text={block.text} />
          </div>
        );
      })}
    </div>
  );
}

function MarkdownBlock({ text }: { text: string }) {
  return (
    <ReactMarkdown
      remarkPlugins={[remarkGfm]}
      components={{
        h1: ({ children }) => (
          <h1
            id={slugify(textOf(children))}
            className="mt-10 mb-3 scroll-mt-24 text-[26px] leading-tight font-bold tracking-tight text-ink-950 first:mt-0"
          >
            {children}
          </h1>
        ),
        h2: ({ children }) => (
          <h2
            id={slugify(textOf(children))}
            className="mt-9 mb-2.5 scroll-mt-24 text-[19px] leading-snug font-semibold tracking-tight text-ink-900"
          >
            {children}
          </h2>
        ),
        h3: ({ children }) => (
          <h3
            id={slugify(textOf(children))}
            className="mt-6 mb-2 scroll-mt-24 text-[16px] font-semibold text-ink-900"
          >
            {children}
          </h3>
        ),
        h4: ({ children }) => (
          <h4
            id={slugify(textOf(children))}
            className="mt-5 mb-1.5 scroll-mt-24 text-[14.5px] font-semibold text-ink-800"
          >
            {children}
          </h4>
        ),
        p: ({ children }) => <p className="my-3">{children}</p>,
        a: ({ children, href }) => {
          const external = href?.startsWith("http");
          return (
            <a
              href={href}
              {...(external ? { target: "_blank", rel: "noreferrer" } : {})}
              className="font-medium text-nc-700 underline decoration-nc-200 underline-offset-2 transition hover:decoration-nc-500"
            >
              {children}
            </a>
          );
        },
        ul: ({ children }) => (
          <ul className="my-3 list-disc space-y-1.5 pl-5 marker:text-ink-400">
            {children}
          </ul>
        ),
        ol: ({ children }) => (
          <ol className="my-3 list-decimal space-y-1.5 pl-5 marker:font-medium marker:text-ink-500">
            {children}
          </ol>
        ),
        li: ({ children }) => <li className="leading-[1.7]">{children}</li>,
        strong: ({ children }) => (
          <strong className="font-semibold text-ink-900">{children}</strong>
        ),
        em: ({ children }) => <em className="text-ink-700">{children}</em>,
        hr: () => <hr className="my-8 border-ink-200" />,
        blockquote: ({ children }) => (
          <blockquote className="my-4 rounded-r-lg border-l-4 border-nc-300 bg-nc-50/50 py-2.5 pr-4 pl-4 text-ink-600">
            {children}
          </blockquote>
        ),
        table: ({ children }) => (
          <div className="my-5 overflow-x-auto rounded-xl border border-ink-200">
            <table className="w-full border-collapse text-[13.5px]">{children}</table>
          </div>
        ),
        th: ({ children }) => (
          <th className="border-b border-ink-200 bg-ink-50 px-3.5 py-2.5 text-left font-semibold text-ink-900">
            {children}
          </th>
        ),
        td: ({ children }) => (
          <td className="border-b border-ink-100 px-3.5 py-2.5 align-top text-ink-600">
            {children}
          </td>
        ),
        code: ({ children, className }) => {
          const isBlock = className?.includes("language-");
          if (isBlock) {
            return (
              <code className="block overflow-x-auto bg-ink-950 p-4 font-mono text-[12.5px] leading-relaxed text-ink-100">
                {children}
              </code>
            );
          }
          return (
            <code className="rounded bg-ink-100 px-1.5 py-0.5 font-mono text-[13px] text-nc-800">
              {children}
            </code>
          );
        },
        pre: ({ children }) => (
          <pre className="nc-scroll-thin my-5 overflow-x-auto rounded-xl border border-ink-800 bg-ink-950">
            {children}
          </pre>
        ),
      }}
    >
      {text}
    </ReactMarkdown>
  );
}

type Block =
  | { type: "text"; text: string }
  | { type: "media"; index: number }
  | { type: "block"; index: number };

function slugify(s: string): string {
  return s
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, "")
    .trim()
    .replace(/\s+/g, "-");
}

function textOf(children: React.ReactNode): string {
  if (typeof children === "string") return children;
  if (Array.isArray(children)) return children.map(textOf).join("");
  if (children && typeof children === "object" && "props" in children) {
    return textOf((children as { props: { children?: React.ReactNode } }).props.children);
  }
  return "";
}

function splitMediaBlocks(content: string): Block[] {
  const blocks: Block[] = [];
  const re = /\{\{(MEDIA|BLOCK):(\d+)\}\}/g;
  let last = 0;
  let m: RegExpExecArray | null;

  while ((m = re.exec(content))) {
    const before = content.slice(last, m.index);
    if (before.trim()) blocks.push({ type: "text", text: before });
    if (m[1] === "MEDIA") {
      blocks.push({ type: "media", index: Number(m[2]) });
    } else {
      blocks.push({ type: "block", index: Number(m[2]) });
    }
    last = m.index + m[0].length;
  }

  const tail = content.slice(last);
  if (tail.trim()) blocks.push({ type: "text", text: tail });

  return blocks;
}

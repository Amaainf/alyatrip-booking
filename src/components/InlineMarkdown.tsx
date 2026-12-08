import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

/**
 * Renders inline markdown (code spans, bold, links) as inline content only —
 * no block-level <p> wrapper, so it is safe to nest inside a <p>.
 */
export default function InlineMarkdown({ content }: { content: string }) {
  return (
    <ReactMarkdown
      remarkPlugins={[remarkGfm]}
      components={{
        p: ({ children }) => <>{children}</>,
        div: ({ children }) => <>{children}</>,
        span: ({ children }) => <>{children}</>,
        a: ({ children, href }) => (
          <a href={href} className="text-nc-700 underline">
            {children}
          </a>
        ),
        code: ({ children }) => (
          <code className="rounded bg-ink-100 px-1 py-0.5 font-mono text-[12px] text-nc-800">
            {children}
          </code>
        ),
        strong: ({ children }) => (
          <strong className="font-semibold text-ink-800">{children}</strong>
        ),
        em: ({ children }) => <em>{children}</em>,
        br: () => <br />,
      }}
    >
      {content}
    </ReactMarkdown>
  );
}

import { codeToHtml } from "shiki";

const LANG_MAP: Record<string, string> = {
  bash: "bash",
  shell: "bash",
  sh: "bash",
  curl: "bash",
  node: "javascript",
  nodejs: "javascript",
  javascript: "javascript",
  js: "javascript",
  typescript: "typescript",
  ts: "typescript",
  python: "python",
  py: "python",
  go: "go",
  java: "java",
  json: "json",
  yaml: "yaml",
  yml: "yaml",
  html: "html",
  php: "php",
  ruby: "ruby",
  swift: "swift",
  kotlin: "kotlin",
  csharp: "csharp",
  cpp: "cpp",
  rust: "rust",
};

export function normalizeLang(lang: string): string {
  const key = lang.toLowerCase().trim();
  return LANG_MAP[key] ?? "text";
}

export async function highlight(code: string, lang: string): Promise<string> {
  const language = normalizeLang(lang);
  try {
    return await codeToHtml(code, {
      lang: language,
      theme: "github-dark",
    });
  } catch {
    return await codeToHtml(code, {
      lang: "text",
      theme: "github-dark",
    });
  }
}

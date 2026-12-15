import { codeToHtml } from "shiki";

export async function highlightCode(
  code: string,
  lang: string = "python"
): Promise<string> {
  try {
    return await codeToHtml(code.trimEnd(), {
      lang,
      themes: {
        light: "github-light",
        dark: "github-dark-dimmed",
      },
    });
  } catch {
    const escaped = code
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;");
    return `<pre><code>${escaped}</code></pre>`;
  }
}


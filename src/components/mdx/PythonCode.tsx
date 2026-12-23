import React from "react";
import { Terminal } from "lucide-react";
import { highlightCode } from "@/lib/shiki";
import { CodeOutput } from "./CodeOutput";
import { CopyButton } from "./CopyButton";
import { PythonCell } from "@/components/widgets";

const LANGUAGES: Record<string, string> = { py: "python", ts: "typescript", sql: "sql", tsx: "tsx", js: "javascript", css: "css", html: "html", json: "json", toml: "toml", yml: "yaml", md: "markdown", example: "ini" };

interface PythonCodeProps {
  /** A file in code/<chapter slug>/. */
  file: string;
  /** Filled in from the file by src/lib/book.mjs, never typed. */
  code: string;
  output?: string;
  /** For a listing that also runs in a browser: what that takes, as JSON */
  run?: string;
  /** Otherwise what it needs that the browser's Python comes without */
  needs?: string;
}

export async function PythonCode({ file, code, output, run, needs }: PythonCodeProps) {
  const lang = LANGUAGES[file.split(".").pop() ?? ""] ?? "text";
  const html = await highlightCode(code, lang);
  const highlighted = <div className="shiki-wrapper overflow-x-auto" dangerouslySetInnerHTML={{ __html: html }} />;
  if (run) {
    return (
      <PythonCell file={file} code={code} output={output} {...JSON.parse(run)}>
        {highlighted}
      </PythonCell>
    );
  }
  return (
    <div className="not-prose brutal-card my-6 overflow-hidden">
      <div className="flex items-center justify-between border-b-[1.5px] border-[var(--border-color)] bg-[var(--bg-subtle)] px-3.5 py-2 text-xs text-ink">
        <div className="flex items-center gap-2 font-mono font-semibold">
          <Terminal className="h-3.5 w-3.5" />
          <span>{file}</span>
        </div>
        <CopyButton text={code} label="Copy" className="bg-surface text-[11px] font-medium transition-colors hover:bg-[#5eead4] hover:text-slate-950" />
      </div>
      {highlighted}
      <CodeOutput output={output} />
      {needs && (
        <p className="no-print border-t border-hairline px-3.5 py-2.5 text-xs text-muted">
          To run this one, copy it to your own computer. This page’s Python comes without {needs}.
        </p>
      )}
    </div>
  );
}

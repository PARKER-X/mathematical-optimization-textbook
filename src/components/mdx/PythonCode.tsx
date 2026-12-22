import React from "react";
import { Terminal } from "lucide-react";
import { highlightCode } from "@/lib/shiki";
import { CodeOutput } from "./CodeOutput";
import { CopyButton } from "./CopyButton";

const LANGUAGES: Record<string, string> = { py: "python", ts: "typescript", sql: "sql" };

interface PythonCodeProps {
  /** A file in code/<chapter slug>/. */
  file: string;
  /** Filled in from the file by src/lib/book.mjs, never typed. */
  code: string;
  output?: string;
}

export async function PythonCode({ file, code, output }: PythonCodeProps) {
  const lang = LANGUAGES[file.split(".").pop() ?? ""] ?? "text";
  const html = await highlightCode(code, lang);
  return (
    <div className="not-prose brutal-card my-6 overflow-hidden">
      <div className="flex items-center justify-between border-b-[1.5px] border-[var(--border-color)] bg-[var(--bg-subtle)] px-3.5 py-2 text-xs text-ink">
        <div className="flex items-center gap-2 font-mono font-semibold">
          <Terminal className="h-3.5 w-3.5" />
          <span>{file}</span>
        </div>
        <CopyButton text={code} label="Copy" className="bg-surface text-[11px] font-medium transition-colors hover:bg-[#5eead4] hover:text-slate-950" />
      </div>
      <div className="shiki-wrapper overflow-x-auto" dangerouslySetInnerHTML={{ __html: html }} />
      <CodeOutput output={output} />
    </div>
  );
}

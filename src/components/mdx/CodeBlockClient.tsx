"use client";

import React, { useState } from "react";
import { Check, Copy, Terminal } from "lucide-react";
import { CodeOutput } from "./CodeOutput";

interface CodeBlockClientProps {
  html: string;
  rawCode: string;
  filename: string;
  output?: string;
}

export function CodeBlockClient({
  html,
  rawCode,
  filename,
  output,
}: CodeBlockClientProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(rawCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore
    }
  };

  return (
    <div className="not-prose brutal-card my-6 overflow-hidden">
      <div className="flex items-center justify-between border-b-[1.5px] border-[var(--border-color)] bg-[var(--bg-subtle)] px-3.5 py-2 text-xs text-ink">
        <div className="flex items-center gap-2 font-mono font-semibold">
          <Terminal className="h-3.5 w-3.5" />
          <span>{filename}</span>
        </div>
        <button
          type="button"
          onClick={handleCopy}
          className="no-print inline-flex items-center gap-1 rounded border border-[var(--border-color)] bg-surface px-2 py-0.5 font-mono text-[11px] font-medium hover:bg-[#5eead4] hover:text-slate-950 transition-colors"
        >
          {copied ? (
            <>
              <Check className="h-3 w-3 text-emerald-600" />
              <span>Copied</span>
            </>
          ) : (
            <>
              <Copy className="h-3 w-3" />
              <span>Copy</span>
            </>
          )}
        </button>
      </div>
      <div
        className="shiki-wrapper overflow-x-auto"
        dangerouslySetInnerHTML={{ __html: html }}
      />
      <CodeOutput output={output} />
    </div>
  );
}

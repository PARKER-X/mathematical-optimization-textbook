"use client";

import React, { useState } from "react";
import { Check, Copy, Terminal } from "lucide-react";

interface CodeBlockClientProps {
  html: string;
  rawCode: string;
  language?: string;
  filename?: string;
}

export function CodeBlockClient({
  html,
  rawCode,
  language = "python",
  filename,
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
    <div className="my-6 overflow-hidden rounded-lg border border-hairline bg-[var(--code-bg)]">
      <div className="flex items-center justify-between border-b border-hairline bg-surface/80 px-3.5 py-2 text-xs text-muted">
        <div className="flex items-center gap-2 font-mono">
          <Terminal className="h-3.5 w-3.5 text-accent" />
          <span>{filename || language}</span>
        </div>
        <button
          type="button"
          onClick={handleCopy}
          className="no-print inline-flex items-center gap-1 rounded px-2 py-0.5 text-[11px] hover:bg-[var(--bg-subtle)] hover:text-ink transition-colors"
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
    </div>
  );
}


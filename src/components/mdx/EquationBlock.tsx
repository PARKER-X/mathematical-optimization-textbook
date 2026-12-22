"use client";

import React, { useMemo, useState } from "react";
import katex from "katex";
import { Check, Copy } from "lucide-react";

interface EquationBlockProps {
  id?: string;
  tex: string;
  number?: string;
  caption?: string;
}

export function EquationBlock({ id, tex, number, caption }: EquationBlockProps) {
  const [copied, setCopied] = useState(false);

  const html = useMemo(() => {
    try {
      return katex.renderToString(tex, {
        displayMode: true,
        throwOnError: false,
        strict: false,
      });
    } catch {
      return tex;
    }
  }, [tex]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(tex);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore
    }
  };

  return (
    <div id={id} className="math-block scroll-mt-20 brutal-card group relative my-6 px-4 py-3.5">
      <div className="flex items-center justify-between gap-3">
        <div
          className="min-w-0 flex-1 overflow-x-auto py-1 text-center"
          dangerouslySetInnerHTML={{ __html: html }}
        />
        {number && (
          <span className="shrink-0 pl-1 font-mono text-xs font-semibold text-muted select-none">
            ({number})
          </span>
        )}
      </div>

      <button
        type="button"
        onClick={handleCopy}
        title="Copy LaTeX"
        className="no-print absolute right-2 top-2 inline-flex items-center gap-1 rounded border border-[var(--border-color)] bg-paper px-2 py-0.5 font-mono text-[10px] font-semibold text-ink opacity-0 transition-opacity group-hover:opacity-100"
      >
        {copied ? (
          <>
            <Check className="h-3 w-3 text-emerald-600" />
            <span>Copied</span>
          </>
        ) : (
          <>
            <Copy className="h-3 w-3" />
            <span>LaTeX</span>
          </>
        )}
      </button>

      {caption && (
        <p className="mt-1.5 text-center font-mono text-[11px] text-muted">
          {caption}
        </p>
      )}
    </div>
  );
}

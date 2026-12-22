"use client";

import React, { useState } from "react";
import { Check, Copy } from "lucide-react";

/** Copies `text`. The only part of an equation or listing that has to run in the browser. */
export function CopyButton({ text, label, title, className }: { text: string; label: string; title?: string; className: string }) {
  const [copied, setCopied] = useState(false);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // The browser may refuse; the text can still be selected
    }
  };

  return (
    <button type="button" onClick={copy} title={title} className={`no-print inline-flex items-center gap-1 rounded border border-[var(--border-color)] px-2 py-0.5 font-mono ${className}`}>
      {copied ? <Check className="h-3 w-3 text-emerald-600" /> : <Copy className="h-3 w-3" />}
      <span>{copied ? "Copied" : label}</span>
    </button>
  );
}

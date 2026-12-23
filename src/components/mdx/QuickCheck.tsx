"use client";

import React, { useState } from "react";
import { HelpCircle } from "lucide-react";

interface QuickCheckProps {
  question: string;
  options: string[];
  correctIndex: number;
  explanation?: string;
}

export function QuickCheck({
  question,
  options = [],
  correctIndex,
  explanation,
}: QuickCheckProps) {
  const [chosen, setChosen] = useState<number | null>(null);
  if (!options || options.length === 0) return null;

  return (
    <div className="no-print not-prose academic-callout brutal-card my-7 p-5 space-y-3">
      <div className="flex items-center gap-2 border-b border-hairline pb-2 font-mono text-[11px] font-bold uppercase tracking-wider text-ink">
        <HelpCircle className="h-4 w-4 text-[#8b5cf6]" />
        <span>Interactive Quick Check — Problem Statement</span>
      </div>
      <div className="text-[0.95em] leading-[1.7] font-bold text-ink">{question}</div>
      <div className="space-y-2">
        {options.map((opt, idx) => {
          const isChosen = chosen === idx;
          const isRight = idx === correctIndex;
          let cls =
            "border-hairline bg-paper/60 text-ink hover:border-[var(--border-color)]";
          if (chosen !== null) {
            if (isRight) {
              cls = "border-emerald-700 bg-[#86efac] text-slate-950 font-semibold";
            } else if (isChosen) {
              cls = "border-rose-700 bg-rose-200 dark:bg-rose-950/60 text-ink";
            }
          }
          return (
            <button
              key={idx}
              type="button"
              onClick={() => setChosen(idx)}
              className={`w-full rounded-md border px-3 py-2 text-left text-xs transition-colors ${cls}`}
            >
              {opt}
            </button>
          );
        })}
      </div>
      {chosen !== null && explanation && (
        <div className="rounded-md border border-hairline bg-[var(--bg-subtle)]/70 px-3 py-2 text-xs text-muted">
          <strong className="text-ink">
            {chosen === correctIndex ? "✓ Correct: " : "Explanation: "}
          </strong>
          {explanation}
        </div>
      )}
    </div>
  );
}


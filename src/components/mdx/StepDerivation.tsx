"use client";

import React, { useState } from "react";
import { ChevronLeft, ChevronRight, ListOrdered } from "lucide-react";

export interface DerivationStep {
  title: string;
  body: string;
  formula?: string;
}

interface StepDerivationProps {
  title?: string;
  steps: DerivationStep[];
}

export function StepDerivation({
  title = "Interactive Step-by-Step Derivation",
  steps,
}: StepDerivationProps) {
  const [idx, setIdx] = useState(0);
  const [showAll, setShowAll] = useState(false);

  if (!steps || steps.length === 0) return null;

  return (
    <div className="not-prose brutal-card my-7 p-4 sm:p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-hairline pb-2.5">
        <div className="flex items-center gap-2 font-mono text-xs font-bold uppercase tracking-wider text-ink">
          <ListOrdered className="h-4 w-4 text-[#1e3a5f] dark:text-[#5eead4]" />
          <span>{title}</span>
        </div>
        <div className="no-print flex items-center gap-1.5 font-mono text-[11px]">
          <button
            type="button"
            onClick={() => {
              setShowAll(false);
              setIdx((i) => Math.max(0, i - 1));
            }}
            disabled={!showAll && idx === 0}
            className="rounded border border-hairline bg-paper px-2 py-1 text-ink disabled:opacity-40"
          >
            <ChevronLeft className="h-3.5 w-3.5" />
          </button>
          <span className="px-2 text-muted">
            Step {showAll ? steps.length : idx + 1} / {steps.length}
          </span>
          <button
            type="button"
            onClick={() => {
              setShowAll(false);
              setIdx((i) => Math.min(steps.length - 1, i + 1));
            }}
            disabled={!showAll && idx >= steps.length - 1}
            className="rounded border border-[var(--border-color)] bg-[#5eead4] px-2.5 py-1 font-bold text-slate-950 disabled:opacity-40"
          >
            <ChevronRight className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setShowAll((s) => !s)}
            className="ml-1 rounded border border-hairline bg-paper px-2 py-1 text-muted hover:text-ink"
          >
            {showAll ? "Step mode" : "Show all"}
          </button>
        </div>
      </div>

      <div className="space-y-3">
        {steps.map((st, i) => (
          <div
            key={i}
            className={`${showAll || i <= idx ? "" : "hidden print:block"} rounded-lg border p-3.5 transition-colors print:break-inside-avoid ${
              !showAll && i === idx
                ? "border-[var(--border-color)] bg-[#fcd34d]/20"
                : "border-hairline bg-paper/60"
            }`}
          >
            <div className="font-mono text-[11px] font-bold text-ink">
              Step {i + 1}: {st.title}
            </div>
            <p className="mt-1 text-xs sm:text-sm leading-relaxed text-ink/90">
              {st.body}
            </p>
            {st.formula && (
              <div className="mt-2 rounded border border-hairline bg-surface px-3 py-2 font-mono text-xs text-ink overflow-x-auto">
                {st.formula}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}


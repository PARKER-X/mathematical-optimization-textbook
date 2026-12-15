"use client";

import React, { useId, useState } from "react";
import { Calculator, CheckCircle2, XCircle } from "lucide-react";

interface NumericCheckProps {
  prompt: string;
  answer: number;
  tolerance?: number;
  unit?: string;
  hint?: string;
  explanation?: string;
}

export function NumericCheck({
  prompt,
  answer,
  tolerance = 0.05,
  unit = "",
  hint,
  explanation,
}: NumericCheckProps) {
  const inputId = useId();
  const [input, setInput] = useState("");
  const [status, setStatus] = useState<"idle" | "correct" | "wrong">("idle");

  const handleCheck = (e: React.FormEvent) => {
    e.preventDefault();
    const val = Number(input.trim());
    if (!Number.isFinite(val)) {
      setStatus("wrong");
      return;
    }
    setStatus(Math.abs(val - answer) <= tolerance ? "correct" : "wrong");
  };

  return (
    <div className="not-prose brutal-card my-7 p-5 space-y-3">
      <div className="flex items-center justify-between gap-2 border-b border-hairline pb-2">
        <div className="flex items-center gap-2 font-mono text-[11px] font-bold uppercase tracking-wider text-ink">
          <Calculator className="h-4 w-4 text-[#0d9488] dark:text-[#5eead4]" />
          <span>Compute &amp; Verify — Problem Statement</span>
        </div>
      </div>
      <div className="text-[0.95em] leading-[1.7] font-semibold text-ink">
        {prompt}
      </div>

      <form onSubmit={handleCheck} className="flex flex-wrap items-center gap-2 pt-1">
        <input
          id={inputId}
          name={`numeric-check-${inputId}`}
          aria-label={prompt}
          type="text"
          value={input}
          onChange={(e) => {
            setInput(e.target.value);
            if (status !== "idle") setStatus("idle");
          }}
          placeholder="Enter numeric value..."
          className="w-48 rounded-md border border-[var(--border-color)] bg-paper px-3 py-2 font-mono text-xs text-ink focus:outline-none"
        />
        {unit && <span className="font-mono text-xs text-muted">{unit}</span>}
        <button
          type="submit"
          className="brutal-btn rounded-md bg-[#5eead4] px-4 py-2 font-mono text-xs font-bold text-slate-950"
        >
          Check Answer
        </button>
      </form>

      {status === "correct" && (
        <div className="flex items-start gap-2 rounded-md border border-emerald-700 bg-[#86efac]/40 px-3.5 py-2.5 text-[0.9em] text-ink">
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" />
          <div>
            <strong>Correct ({answer}{unit ? ` ${unit}` : ""})!</strong>{" "}
            {explanation}
          </div>
        </div>
      )}

      {status === "wrong" && (
        <div className="flex items-start gap-2 rounded-md border border-rose-700 bg-rose-200/60 dark:bg-rose-950/40 px-3.5 py-2.5 text-[0.9em] text-ink">
          <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-700" />
          <div>
            <strong>Not quite.</strong> {hint || "Double-check your algebra and signs."}
          </div>
        </div>
      )}
    </div>
  );
}

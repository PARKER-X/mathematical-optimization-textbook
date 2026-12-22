import React from "react";
import clsx from "clsx";
import { ChevronsRight, RotateCcw, StepBack, StepForward } from "lucide-react";

interface StepsProps {
  /** From 0 to `last` */
  step: number;
  last: number;
  onStep: (step: number) => void;
  /** What happens in a step and why */
  explain: (step: number) => React.ReactNode;
}

/** Walks through an algorithm one step at a time. On paper all steps are listed. */
export function Steps({ step, last, onStep, explain }: StepsProps) {
  const move = (to: number, Icon: typeof StepBack, label: string, main = false) => (
    <button
      type="button"
      onClick={() => onStep(to)}
      disabled={to < 0 || to > last || to === step}
      className={clsx(
        "inline-flex items-center gap-1 rounded-md border px-2.5 py-1.5 text-xs font-semibold disabled:opacity-40",
        main ? "border-[var(--border-color)] bg-[#5eead4] text-slate-950" : "border-hairline bg-surface text-ink"
      )}
    >
      <Icon className="h-3 w-3" aria-hidden /> {label}
    </button>
  );
  return (
    <>
      <div className="space-y-3 print:hidden">
        <div className="flex flex-wrap items-center gap-1.5">
          {move(0, RotateCcw, "Start")}
          {move(step - 1, StepBack, "Back")}
          {move(step + 1, StepForward, "Next", true)}
          {move(last, ChevronsRight, "End")}
          <span className="ml-1 font-mono text-xs text-muted">
            Step {step + 1} of {last + 1}
          </span>
        </div>
        <div aria-live="polite" className="space-y-1 text-[13px] leading-relaxed text-ink">
          {explain(step)}
        </div>
      </div>
      <ol className="hidden list-decimal space-y-2 pl-6 text-[13px] leading-relaxed text-ink print:block">
        {Array.from({ length: last + 1 }, (_, i) => (
          <li key={i} className="break-inside-avoid">{explain(i)}</li>
        ))}
      </ol>
    </>
  );
}

/** Shows the current step on screen and the last one on paper, where the picture is complete. */
export function AtStep({ step, last, children }: { step: number; last: number; children: (step: number) => React.ReactNode }) {
  if (step === last) return children(last);
  return (
    <>
      <div className="print:hidden">{children(step)}</div>
      <div className="hidden print:block">{children(last)}</div>
    </>
  );
}

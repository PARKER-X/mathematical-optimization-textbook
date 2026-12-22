import React from "react";
import { ChevronsRight, RotateCcw, StepBack, StepForward } from "lucide-react";

/** Start, back, next and end, for step 0 to `last`. */
export function Stepper({ step, last, onStep }: { step: number; last: number; onStep: (step: number) => void }) {
  const button = "inline-flex items-center gap-1 rounded-md border px-2.5 py-1.5 text-xs font-semibold disabled:opacity-40";
  const plain = `${button} border-hairline bg-surface text-ink`;
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      <button type="button" onClick={() => onStep(0)} disabled={step === 0} className={plain}>
        <RotateCcw className="h-3 w-3" aria-hidden /> Start
      </button>
      <button type="button" onClick={() => onStep(step - 1)} disabled={step === 0} className={plain}>
        <StepBack className="h-3 w-3" aria-hidden /> Back
      </button>
      <button
        type="button"
        onClick={() => onStep(step + 1)}
        disabled={step === last}
        className={`${button} border-[var(--border-color)] bg-[#5eead4] text-slate-950`}
      >
        <StepForward className="h-3 w-3" aria-hidden /> Next
      </button>
      <button type="button" onClick={() => onStep(last)} disabled={step === last} className={plain}>
        <ChevronsRight className="h-3 w-3" aria-hidden /> End
      </button>
      <span className="ml-1 font-mono text-xs text-muted">
        Step {step + 1} of {last + 1}
      </span>
    </div>
  );
}

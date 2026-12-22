import React, { useId, useState } from "react";
import { parseProblem } from "@/lib/or/notation";
import type { LinearProgram } from "@/lib/or/simplex";

export interface Preset {
  label: string;
  text: string;
}

export interface Limits {
  variables: [number, number];
  constraints: number;
}

/** The typed text and the last problem in it that could be read, so a picture stays while someone types. */
export function useProblem(initial: string, limits: Limits) {
  const read = (text: string) => {
    const result = parseProblem(text);
    if ("error" in result) return { problem: null, error: result.error };
    const [least, most] = limits.variables;
    const { names, constraints } = result.problem;
    if (names.length < least || names.length > most) {
      return { problem: null, error: least === most ? `This picture needs exactly ${most} variables. Yours has ${names.length}.` : `Use at most ${most} variables here.` };
    }
    if (constraints.length > limits.constraints) return { problem: null, error: `Use at most ${limits.constraints} constraints here.` };
    return { problem: result.problem, error: null };
  };
  const start = initial.split(/\s*;\s*/).join("\n");
  const [state, setState] = useState<{ text: string; problem: LinearProgram | null; error: string | null }>(() => ({ text: start, ...read(start) }));
  return {
    ...state,
    start,
    edit: (text: string) => setState((old) => ({ text, problem: read(text).problem ?? old.problem, error: read(text).error })),
  };
}

export function ProblemEditor({
  text,
  error,
  presets,
  onEdit,
}: {
  text: string;
  error: string | null;
  presets: Preset[];
  onEdit: (text: string) => void;
}) {
  const id = useId();
  return (
    <div className="space-y-2 text-xs">
      <label htmlFor={id} className="block font-semibold text-ink">Your problem</label>
      <textarea
        id={id}
        value={text}
        onChange={(event) => onEdit(event.target.value)}
        rows={Math.max(4, text.split("\n").length)}
        spellCheck={false}
        autoCapitalize="off"
        aria-invalid={error !== null}
        aria-describedby={`${id}-help`}
        className="w-full resize-y rounded-md border border-hairline bg-paper px-2.5 py-2 font-mono text-base leading-relaxed text-ink sm:text-[13px]"
      />
      <p id={`${id}-help`} aria-live="polite" className={error ? "font-semibold text-red-700 dark:text-red-400" : "text-muted"}>
        {error ?? "First the objective, then one constraint per line. Every variable is at least zero."}
      </p>
      <div className="flex flex-wrap gap-1.5">
        {presets.map((preset) => (
          <button
            key={preset.label}
            type="button"
            onClick={() => onEdit(preset.text.split("; ").join("\n"))}
            className="rounded border border-hairline bg-paper px-2 py-1 font-semibold text-ink hover:border-[var(--border-color)]"
          >
            {preset.label}
          </button>
        ))}
      </div>
    </div>
  );
}

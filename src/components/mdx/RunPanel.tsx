import React, { useEffect, useRef, useState } from "react";
import { Play, Square } from "lucide-react";
import { type Run, runPython } from "@/lib/python/client";
import { downloadSize } from "@/lib/python/download";

/** What a page needs to run a listing, filled in by src/lib/listings.mjs */
export interface RunInfo {
  /** The files beside it that it imports */
  beside: Record<string, string>;
  packages: string[];
}

interface RunPanelProps extends RunInfo {
  file: string;
  /** As the reader left it */
  code: string;
  /** Whether the reader changed it */
  changed: boolean;
  /** What it printed when the book was made */
  output?: string;
}

type State =
  | { at: "start" }
  | { at: "running"; stage: string }
  | { at: "end"; how: "finished" | "failed" | "stopped"; message?: string };

const clean = (text: string) => text.replace(/[ \t]+$/gm, "").trimEnd();

/** Runs a listing in the reader's browser and shows what it prints, under the output in the book. */
export function RunPanel({ file, code, changed, output = "", beside, packages }: RunPanelProps) {
  const [state, setState] = useState<State>({ at: "start" });
  const [printed, setPrinted] = useState<{ text: string; error: boolean }[]>([]);
  const [ran, setRan] = useState({ code, changed });
  const run = useRef<Run | null>(null);
  useEffect(() => () => run.current?.stop(), []);

  const start = () => {
    setPrinted([]);
    setRan({ code, changed });
    setState({ at: "running", stage: "Starting" });
    run.current = runPython({ file: file.split("/").pop() ?? file, code, beside }, (reply) => {
      if (reply.type === "stage") setState({ at: "running", stage: reply.stage });
      if (reply.type === "output") {
        setPrinted((old) => {
          const last = old[old.length - 1];
          return last?.error === reply.error ? [...old.slice(0, -1), { ...last, text: last.text + reply.text }] : [...old, reply];
        });
      }
      if (reply.type === "end") setState({ at: "end", how: reply.how });
      if (reply.type === "error") setState({ at: "end", how: "failed", message: reply.message });
    });
  };
  const stop = () => {
    run.current?.stop();
    setState({ at: "end", how: "stopped" });
  };

  const running = state.at === "running";
  return (
    <div className="no-print space-y-2 border-t border-hairline px-3.5 py-2.5 text-ink">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2 text-xs">
        <button
          type="button"
          onClick={running ? stop : start}
          className="inline-flex items-center gap-1.5 rounded border border-[var(--border-color)] bg-[#5eead4] px-3 py-1 font-mono font-bold text-slate-950"
        >
          {running ? <Square className="h-3 w-3" /> : <Play className="h-3 w-3" />}
          {running ? "Stop" : state.at === "end" ? "Run again" : "Run"}
        </button>
        <p role="status" className="min-w-0 flex-1 basis-48 text-muted">
          {state.at === "start" && `Runs in your browser. The first run takes a while, because it downloads about ${downloadSize(packages)} MB from the public service cdn.jsdelivr.net.`}
          {state.at === "running" && `${state.stage}…`}
          {state.at === "end" && (state.message ?? verdict(state.how, ran, clean(printed.filter(({ error }) => !error).map(({ text }) => text).join("")), output))}
        </p>
      </div>
      {packages.includes("pulp") && <p className="text-[11px] text-muted">Here PuLP solves with HiGHS, because its usual solver, CBC, does not run in a browser.</p>}
      {printed.length > 0 && (
        <div>
          <p className="font-mono text-[11px] font-semibold text-muted">Your run</p>
          <pre tabIndex={0} aria-label="Output of your run" className="mt-1 max-h-80 overflow-auto font-mono text-xs leading-relaxed">
            {printed.map(({ text, error }, i) => (
              <span key={i} className={error ? "text-red-700 dark:text-red-400" : undefined}>{text}</span>
            ))}
          </pre>
        </div>
      )}
    </div>
  );
}

function verdict(how: "finished" | "failed" | "stopped", ran: { changed: boolean }, printed: string, output: string) {
  if (how === "stopped") return "Stopped.";
  if (how === "failed") return "Stopped with an error. Its last line says what went wrong.";
  if (ran.changed) return printed ? "Finished, with your changes." : "Finished, with your changes. It printed nothing.";
  if (printed === output) return "Finished. It printed the same as in the book.";
  return "Finished. Not everything is as in the book: the browser has other versions of the solvers, which may round differently or choose another plan that is equally good.";
}

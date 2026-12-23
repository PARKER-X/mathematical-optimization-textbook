"use client";

import React, { useEffect, useRef, useState } from "react";
import { button, Slider } from "@/components/kit/Controls";
import { ProblemEditor } from "@/components/kit/ProblemEditor";
import { Remark, Widget } from "@/components/kit/Widget";
import { showName } from "@/lib/or/notation";
import { solve } from "@/lib/solver/client";
import { gapOf, type Model, type Progress, type Solution } from "@/lib/solver/model";
import { PRESETS } from "@/lib/solver/presets";
import { readModel } from "@/lib/solver/read";

interface Answer {
  text: string;
  model: Model;
  solution: Solution;
}

const HELP = "First the objective, then one limit per line, with a name if you like. Variables are at least zero. End with “whole x1, x2” for whole numbers, “yesno” for 0 or 1, or “free” for variables that may be negative.";

/** Numbers as a solver gives them: no more digits than it can stand for */
function shown(value: number | null) {
  if (value === null) return "–";
  const tidy = Math.abs(value) < 1e-9 ? 0 : Number(value.toPrecision(10));
  return tidy.toLocaleString("en-US", { maximumFractionDigits: 4 }).replace("-", "−");
}

const seconds = (value: number) => (value < 0.1 ? "less than 0.1 seconds" : `${value.toFixed(1)} seconds`);
const count = (value: number, what: string) => `${value.toLocaleString("en-US")} ${what}${value === 1 ? "" : "s"}`;
const percent = (share: number) => (share < 0.0001 ? "less than 0.01%" : `${(100 * share).toFixed(2)}%`);
const list = (items: string[]) => (items.length < 2 ? items.join("") : `${items.slice(0, -1).join(", ")} and ${items[items.length - 1]}`);

function headline({ status, value }: Solution) {
  if (status === "optimal") return `Optimal: ${shown(value)}`;
  if (status === "stopped") return value === null ? "Stopped: no plan yet" : `Stopped: best so far ${shown(value)}`;
  return { infeasible: "Infeasible", unbounded: "Unbounded", failed: "No answer" }[status];
}

function explain({ model, solution }: Answer): string {
  const { status, value, bound, conflict, ray, nodes } = solution;
  const whole = model.variables.some((variable) => variable.whole);
  const names = model.variables.map(({ name }) => showName(name));
  if (status === "optimal") {
    if (!whole) return "Optimal: this plan keeps every limit, and HiGHS has proved that no other plan is better.";
    // No more than rounding may be between them before the plan is called proved
    return Math.abs(bound! - value!) > Math.max(1e-6, 1e-9 * Math.abs(value!))
      ? `HiGHS stopped after ${count(nodes, "node")} of the tree, because the gap is small enough. This plan is worth ${shown(value)}, and no plan can be worth ${model.goal === "max" ? "more" : "less"} than ${shown(bound)}. By default HiGHS calls a plan optimal when the gap is below 0.01%, so “optimal” can still leave a little room.`
      : `Optimal: ${nodes === 0 ? "even without searching" : `after ${count(nodes, "node")} of the search tree`}, HiGHS has proved that no other plan is better.`;
  }
  if (status === "infeasible") {
    if (!conflict) return "Infeasible: with fractions there would be a plan, but there is none in whole numbers.";
    const parts = [
      ...conflict.rows.map((row) => `“${model.constraints[row].name}”`),
      ...conflict.bounds.map(({ variable, side }) => `${names[variable]} ${side === "lower" ? "≥" : "≤"} ${shown(model.variables[variable][side])}`),
    ];
    return `Infeasible: no plan keeps all limits. ${list(parts)} cannot ${parts.length === 1 ? "be met" : "all hold together"}. Drop or loosen one of them and this conflict is gone, though another may remain.`;
  }
  if (status === "unbounded") {
    const steps = ray?.flatMap((step, j) => (Math.abs(step) > 1e-9 ? [`${names[j]} by ${step > 0 ? "+" : ""}${shown(step)}`] : []));
    return `Unbounded: the value can improve without end${steps?.length ? `. Change ${list(steps)} again and again, and every limit still holds` : ""}. A real problem always has a limit, so one is missing from the model.`;
  }
  if (status === "stopped") {
    const gap = gapOf(solution);
    if (value === null) return `Stopped after ${seconds(solution.seconds)} and ${count(nodes, "node")} without finding a plan. That does not mean there is none: the search simply was not finished.`;
    return `Stopped after ${seconds(solution.seconds)}. This plan keeps every limit, but it is not proved to be the best${gap === null ? "" : `: a better one could be worth as ${model.goal === "max" ? "much" : "little"} as ${shown(bound)}, a gap of ${percent(gap)}`}.`;
  }
  return "HiGHS could not settle this model. Very large and very small numbers side by side are the usual reason.";
}

export function SolverView({ start, ...first }: { start: string; model: Model; solution: Solution }) {
  const [text, setText] = useState(start);
  const [answer, setAnswer] = useState<Answer>({ text: start, ...first });
  const [limit, setLimit] = useState(10);
  const [running, setRunning] = useState<null | "loading" | Progress>(null);
  const [trouble, setTrouble] = useState<string | null>(null);
  const stop = useRef<(() => void) | null>(null);
  useEffect(() => () => stop.current?.(), []);

  const read = readModel(text);
  const error = "error" in read ? read.error : null;
  const { model, solution } = answer;
  const whole = "model" in read && read.model.variables.some((variable) => variable.whole);

  const edit = (next: string) => {
    halt();
    setText(next);
  };
  const halt = () => {
    stop.current?.();
    stop.current = null;
    setRunning(null);
  };

  const run = () => {
    if ("error" in read) return;
    halt();
    setTrouble(null);
    setRunning("loading");
    // What is known so far, for a reader who stops the search
    let known: Progress = { value: null, bound: null, nodes: 0, seconds: 0 };
    const { stop: end } = solve({ model: read.model, seconds: limit }, (reply) => {
      if (reply.type === "progress") known = { ...known, ...reply.progress };
      if (reply.type === "ready" || reply.type === "progress") return setRunning({ ...known });
      stop.current = null;
      setRunning(null);
      if (reply.type === "solved") setAnswer({ text, model: read.model, solution: reply.solution });
      else setTrouble(reply.message);
    });
    stop.current = () => end();
  };

  const cancel = () => {
    const known = running;
    halt();
    if (known === null || known === "loading" || "error" in read) return;
    setAnswer({
      text,
      model: read.model,
      solution: { status: "stopped", ...known, x: known.x ?? null, value: known.x ? known.value : null, activity: known.x ? activity(read.model, known.x) : null, prices: null, reducedCosts: null, conflict: null, ray: null, iterations: 0 },
    });
  };

  const old = answer.text !== text;
  const status =
    running === "loading" ? "Loading HiGHS…" : running ? `Searching: ${count(running.nodes, "node")}, ${running.seconds.toFixed(1)} s` : error ? "Not readable yet" : old ? "Changed: press Solve" : headline(solution);

  return (
    <Widget
      title="Solve your own model"
      about="Your model is solved by HiGHS, the open-source solver that SciPy uses as well. It runs in this page, so what you type stays on your computer."
      result={status}
      onReset={() => {
        edit(start);
        setTrouble(null);
        setAnswer({ text: start, ...first });
      }}
      tries={[
        "Press “No plan possible”, then Solve. HiGHS names the limits that contradict each other. Loosen one of them and solve again.",
        "Press “Limit forgotten” and solve. Then add a limit of your own so that the best value becomes finite.",
        "Press “Too hard”. It has five variables and one equation, but the search runs into the time limit without an answer. In fact no plan exists: 89,643,481 is the largest number that cannot be made from these five.",
        "Press “Good enough”. The model is almost the same, but the answer comes at once, because HiGHS accepts a tiny gap. It is not the best plan: 89,643,480 can be made too.",
      ]}
    >
      <div className="grid gap-5 md:grid-cols-2 print:grid-cols-2">
        <div className="min-w-0 space-y-3">
          <ProblemEditor text={text} error={error} help={HELP} presets={[{ label: "Start", text: start.split("\n").join("; ") }, ...PRESETS]} onEdit={edit} />
          {whole && <Slider label="Time limit" value={limit} shown={`${limit} seconds`} min={2} max={60} step={1} onChange={setLimit} />}
          <div className="flex flex-wrap items-center gap-2 print:hidden">
            <button type="button" onClick={run} disabled={error !== null || running !== null} className="rounded border border-[var(--border-color)] bg-[#5eead4] px-4 py-1.5 text-xs font-bold text-slate-950 disabled:opacity-50">
              Solve
            </button>
            {running !== null && (
              <button type="button" onClick={cancel} className={button}>
                Stop
              </button>
            )}
            <span className="text-[11px] text-muted">The first time downloads 1.4 MB.</span>
          </div>
        </div>
        <div className={`min-w-0 space-y-4 ${old || running ? "opacity-50" : ""}`}>
          {trouble ? <p role="alert" className="text-[13px] font-semibold text-red-700 dark:text-red-400">{trouble}</p> : <Remark>{explain(answer)}</Remark>}
          {solution.x && <Results {...answer} />}
          <p className="text-[11px] text-muted">
            {count(model.variables.length, "variable")}, {count(model.constraints.length, "limit")}, {solution.status === "stopped" ? "searched for" : "solved in"} {seconds(solution.seconds)}
            {solution.iterations > 0 && ` with ${count(solution.iterations, "simplex step")}`}.
          </p>
        </div>
      </div>
    </Widget>
  );
}

function activity({ constraints }: Model, x: number[]) {
  return constraints.map(({ terms }) => terms.reduce((sum, [j, value]) => sum + value * x[j], 0));
}

function Results({ model, solution: { x, activity, prices, reducedCosts } }: Answer) {
  const cell = "py-1 pl-3 text-right font-mono";
  const head = "py-1 pl-3 text-right font-semibold text-muted";
  return (
    <div className="space-y-4 overflow-x-auto text-xs text-ink">
      <table className="w-full">
        <thead className="border-b border-hairline">
          <tr>
            <th className="py-1 text-left font-semibold text-muted">Variable</th>
            <th className={head}>Value</th>
            {reducedCosts && <th className={head}>Reduced cost</th>}
          </tr>
        </thead>
        <tbody>
          {model.variables.map(({ name }, j) => (
            <tr key={name}>
              <th scope="row" className="py-1 text-left font-mono font-normal">{showName(name)}</th>
              <td className={`${cell} font-bold`}>{shown(x![j])}</td>
              {reducedCosts && <td className={cell}>{shown(reducedCosts[j])}</td>}
            </tr>
          ))}
        </tbody>
      </table>
      {model.constraints.length > 0 && (
        <table className="w-full">
          <thead className="border-b border-hairline">
            <tr>
              <th className="py-1 text-left font-semibold text-muted">Limit</th>
              <th className={head}>Used</th>
              <th className={head}>Of</th>
              {prices && <th className={head}>Shadow price</th>}
            </tr>
          </thead>
          <tbody>
            {model.constraints.map(({ name, lower, upper }, i) => (
              <tr key={name}>
                <th scope="row" className="py-1 text-left font-normal">{name}</th>
                <td className={`${cell} font-bold`}>{shown(activity![i])}</td>
                <td className={cell}>
                  {lower === upper ? "=" : Number.isFinite(upper) ? "≤" : "≥"} {shown(Number.isFinite(upper) ? upper : lower)}
                </td>
                {prices && <td className={cell}>{shown(prices[i])}</td>}
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}

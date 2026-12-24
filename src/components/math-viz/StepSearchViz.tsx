"use client";

import React, { useState } from "react";
import clsx from "clsx";
import { button, Checkbox, Choice, Presets } from "@/components/kit/Controls";
import { LpPicture } from "@/components/kit/LpPicture";
import { Dot, ORANGE, type Position } from "@/components/kit/Plot";
import { Columns, Remark, Widget } from "@/components/kit/Widget";
import { linearProgram } from "@/lib/or/simplex";

const APEX = linearProgram("max", [40, 50], [[[2, 1], "<=", 100], [[1, 2], "<=", 80]]);
const profit = ([valves, pumps]: Position) => 40 * valves + 50 * pumps;
const fits = ([valves, pumps]: Position) => valves >= 0 && pumps >= 0 && 2 * valves + pumps <= 100 && valves + 2 * pumps <= 80;

const ALONE: Position[] = [[1, 0], [0, 1], [-1, 0], [0, -1]];
const TRADES: Position[] = [[2, -1], [-1, 1], [1, -1], [-2, 1]];
const STARTS: { label: string; plan: Position }[] = [
  { label: "Start with nothing", plan: [0, 0] },
  { label: "Start with pumps", plan: [0, 40] },
  { label: "Start with valves", plan: [50, 0] },
];

const signed = (value: number) => (value > 0 ? `+${value}` : value < 0 ? `−${-value}` : "±0");
const words = ([valves, pumps]: Position) =>
  [[valves, "valve"], [pumps, "pump"]].filter(([n]) => n).map(([n, name]) => `${signed(n as number)} ${name}${Math.abs(n as number) === 1 ? "" : "s"}`).join(", ");

/** Search by small steps: the reader looks at the neighbors of a plan and moves to a better one. */
export function StepSearchViz() {
  const [path, setPath] = useState<Position[]>([[0, 0]]);
  const [size, setSize] = useState<"1" | "5" | "10">("5");
  const [trades, setTrades] = useState(false);

  const plan = path[path.length - 1];
  const moves = [...ALONE, ...(trades ? TRADES : [])].map((move) => {
    const change = move.map((n) => n * Number(size)) as Position;
    const to = plan.map((n, axis) => n + change[axis]) as Position;
    return { change, to, gain: profit(to) - profit(plan), allowed: fits(to) };
  });
  const better = moves.filter(({ allowed, gain }) => allowed && gain > 0).sort((a, b) => b.gain - a.gain);
  const go = (to: Position) => setPath([...path, to].slice(-200));
  const reset = () => { setPath([[0, 0]]); setSize("5"); setTrades(false); };

  return (
    <Widget
      title="Search by small steps"
      about="Look at the plans next to yours and move to a better one. Stop when no step helps."
      result={`${profit(plan).toLocaleString("en-US")} USD`}
      onReset={reset}
      tries={[
        "Take the best step again and again. You end at 40 pumps, and no single step is better. Is it the best plan?",
        "Now allow trades and go on. The same search finds a way out.",
        "Start with valves, with and without trades.",
        "With trades, steps of 10 stop early from some places. Make the steps smaller at the end.",
      ]}
    >
      <Presets items={STARTS} onPick={({ plan }) => setPath([plan])} />
      <Columns>
        <LpPicture problem={APEX} axes={["valves", "pumps"]} label={`The plan with ${plan[0]} valves and ${plan[1]} pumps, reached in ${path.length - 1} steps.`}>
          {(scale) => (
            <>
              <polyline points={scale.points(path)} strokeWidth={2} className={clsx("fill-none", ORANGE)} />
              <Dot scale={scale} at={plan} label={`(${plan[0]}, ${plan[1]})`} />
            </>
          )}
        </LpPicture>
        <div className="space-y-3">
          <Choice label="Size of a step" value={size} options={{ "1": "1", "5": "5", "10": "10" }} onChange={setSize} />
          <Checkbox checked={trades} onChange={setTrades}>Allow trades between valves and pumps</Checkbox>
          <button type="button" className={clsx(button, "disabled:opacity-50 print:hidden")} disabled={better.length === 0} onClick={() => go(better[0].to)}>Take the best step</button>
        </div>
      </Columns>
      <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4">
        {moves.map(({ change, to, gain, allowed }, i) => (
          <button key={i} type="button" disabled={!allowed} onClick={() => go(to)} className={clsx("rounded border p-2 text-left text-xs", allowed ? "border-hairline bg-paper text-ink hover:border-[var(--border-color)]" : "border-hairline text-muted")}>
            <span className="block">{words(change)}</span>
            <span className={clsx("block font-mono font-semibold", allowed && gain > 0 && "text-teal-700 dark:text-teal-300")}>{allowed ? `${signed(gain)} USD` : "not possible"}</span>
          </button>
        ))}
      </div>
      <Remark>
        {better.length > 0
          ? `${better.length} of the ${moves.length} steps ${better.length === 1 ? "is" : "are"} better than staying.`
          : profit(plan) === 2600
            ? "No step helps, and this is the best plan of all."
            : `No step helps, but this is not the best plan. ${trades ? "Take smaller steps." : "The search looks at one product at a time, and the way up needs both."}`}
      </Remark>
    </Widget>
  );
}

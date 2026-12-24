"use client";

import React, { useState } from "react";
import { button, Choice } from "@/components/kit/Controls";
import { Columns, Remark, Widget } from "@/components/kit/Widget";
import { number, usd } from "@/lib/format";
import { CASES, type CaseName, type Limit, PRODUCTS, PROFIT, smallestConflict, soften, solve, WALL, WORDS } from "@/lib/or/detective";

const TOOLS = { conflict: "Find the smallest conflict", soften: "Let every limit give way", box: "Put it into a box", words: "Check with the bakers' words" };
type Tool = keyof typeof TOOLS;
const START = { which: "monday" as CaseName, off: [] as string[], tool: null as Tool | null, told: false };

const terms = (row: number[]) => row.flatMap((a, j) => (a ? [`${a === 1 ? "" : `${a} `}${PRODUCTS[j]}`] : [])).join(" + ") || "0";

function report(tool: Tool, limits: Limit[]): React.ReactNode {
  const { status, x } = solve(limits);
  if (tool === "conflict") {
    const names = smallestConflict(limits);
    return names.length ? <>These limits cannot hold together: <b>{names.join(", ")}</b>. If you leave out any one of them, the rest can.</> : <>There is a plan, so no limits collide.</>;
  }
  if (tool === "soften") {
    const broken = soften(limits);
    return broken.length ? <>The smallest change that makes a plan possible: {broken.map(({ name, by }) => <b key={name}>{name} by {number(by)} </b>)}</> : <>Nothing has to give. There is a plan that keeps all limits.</>;
  }
  if (tool === "box") {
    if (status === "infeasible") return <>A box does not help here. There is no plan at all.</>;
    const amounts = solve(limits, true).x!;
    const names = PRODUCTS.filter((_, j) => amounts[j] === WALL);
    return names.length ? <>With at most {number(WALL)} of each product, one of them runs to the wall: <b>{names.join(", ")}</b>. No limit holds it.</> : <>With at most {number(WALL)} of each product, none reaches the wall. Every product is held by a real limit.</>;
  }
  if (!x) return <>There is no plan to check.</>;
  return (
    <span className="block space-y-1">
      {WORDS.map(({ text, holds }) => <span key={text} className="block">{holds(x, limits) ? "✓" : <b>✗ broken:</b>} {text}</span>)}
    </span>
  );
}

export function DetectiveViz() {
  const [{ which, off, tool, told }, set] = useState(START);
  const all = CASES[which].limits;
  const limits = all.filter(({ name }) => !off.includes(name));
  const { status, x, value } = solve(limits);
  const change = (part: Partial<typeof START>) => set({ which, off, tool, told, ...part });

  return (
    <Widget
      title="What is wrong with this model?"
      about={`A bakery plans one day. It earns ${PROFIT.map((c, j) => `${c} USD with ${["a bread", "a cake", "a pie"][j]}`).join(", ")}. On most of these days, something is wrong with the model. Use the tools, and switch limits off to test an idea.`}
      result={status}
      onReset={() => set(START)}
      tries={[
        "Monday: first find the conflict with the switches alone. Then compare it with the tool.",
        "Tuesday also has no plan. What tells you that this is a typing mistake, and Monday is not?",
        "Thursday says “optimal”. Which tool finds something, and why do the others not?",
        "On one day, nothing is wrong. Which one?",
      ]}
    >
      <Choice label="Day" value={which} options={Object.fromEntries(Object.entries(CASES).map(([key, { name }]) => [key, name])) as Record<CaseName, string>} onChange={(value) => set({ ...START, which: value })} />
      <Columns>
        <div className="space-y-1.5">
          <p className="text-sm font-semibold text-ink">Limits in the model</p>
          {all.map(({ name, row, relation, rhs }) => (
            <label key={name} className="flex cursor-pointer items-start gap-2 text-sm text-ink">
              <input type="checkbox" className="mt-1" checked={!off.includes(name)} onChange={() => change({ off: off.includes(name) ? off.filter((other) => other !== name) : [...off, name] })} />
              <span className={off.includes(name) ? "text-muted line-through" : ""}>{name}<span className="block font-mono text-xs text-muted">{terms(row)} {relation === "<=" ? "≤" : "≥"} {number(rhs)}</span></span>
            </label>
          ))}
        </div>
        <div className="space-y-3">
          <Remark>
            <b>The solver says: {status}.</b>{" "}
            {x && <>The plan: {x.map((amount, j) => `${number(amount)} ${PRODUCTS[j]}`).join(", ")}. It earns {usd(value!)}.</>}
          </Remark>
          <div className="flex flex-wrap gap-2">
            {(Object.keys(TOOLS) as Tool[]).map((key) => <button key={key} type="button" aria-pressed={tool === key} className={`${button} ${tool === key ? "outline outline-2 outline-ink" : ""}`} onClick={() => change({ tool: key })}>{TOOLS[key]}</button>)}
          </div>
          <div aria-live="polite" className="min-h-24 border border-hairline p-3 text-sm text-ink">{tool ? report(tool, limits) : "Choose a tool."}</div>
          {told ? <Remark>{CASES[which].cause}</Remark> : <button type="button" className={button} onClick={() => change({ told: true })}>Tell me what is wrong</button>}
        </div>
      </Columns>
    </Widget>
  );
}

"use client";

import React, { useState } from "react";
import clsx from "clsx";
import { Choice, Slider } from "@/components/kit/Controls";
import { BLUE, DASHED_INK, Inside, Key, ORANGE, Plot, type Position } from "@/components/kit/Plot";
import { Columns, Facts, Remark, Widget } from "@/components/kit/Widget";
import { fixed } from "@/lib/format";
import { nextShares } from "@/lib/or/chain";

const MONTHS = 24;
const LINES = [ORANGE, BLUE, "stroke-ink"];
type World = "customers" | "swing" | "islands";
const WORLDS: Record<World, { names: string[]; remark: string }> = {
  customers: { names: ["trial", "paying", "at risk"], remark: "The start is forgotten. The shares still belong to moving people: each month as many enter a state as leave it." },
  swing: { names: ["day", "night", "never"], remark: "Everybody changes the side each time. The shares swing forever, although half and half would stay as it is." },
  islands: { names: ["island A", "island B", "island C"], remark: "Nobody travels between B and the others. So the start decides about the end, and it is never forgotten." },
};
const START = { world: "customers" as World, from: 0, month: 0, back: 30 };

export function ChainViz() {
  const [{ world, from, month, back }, set] = useState(START);
  const change = (part: Partial<typeof START>) => set({ world, from, month, back, ...part });
  const { names, remark } = WORLDS[world];
  const moves = {
    customers: [[0.5, 0.4, 0.1], [0, 0.8, 0.2], [0.2, back / 100, 0.8 - back / 100]],
    swing: [[0, 1, 0], [1, 0, 0], [0, 0, 1]],
    islands: [[0.7, 0, 0.3], [0, 1, 0], [0.4, 0, 0.6]],
  }[world];
  const shares = [names.map((_, i) => Number(i === from))];
  for (let n = 0; n < MONTHS; n++) shares.push(nextShares(shares[n], moves));
  const now = shares[month];
  const starts = world === "swing" ? 2 : 3;

  return (
    <Widget
      title="Does the start matter?"
      about="1,000 people stand in one of three states. Each month, each of them moves by chance, with the numbers of the table. The lines show the share in each state."
      result={`month ${month}`}
      onReset={() => set(START)}
      tries={[
        "Move the months forward. When do the lines stop moving? Then change the start. What is different at the end?",
        "Win back more customers at risk. How much does the share of paying customers grow?",
        "Look at the other two worlds. Which property of the first world is missing there?",
      ]}
    >
      <Choice label="World" value={world} options={{ customers: "customers", swing: "swing", islands: "islands" }} onChange={(value) => set({ ...START, world: value })} />
      <Columns>
        <Plot x={[0, MONTHS]} y={[0, 1]} names={["month", "share"]} height={250} label={`After ${month} months: ${names.slice(0, starts).map((name, i) => `${name} ${fixed(100 * now[i], 1)}%`).join(", ")}.`}>
          {(scale) => (
            <>
              <Inside scale={scale}>
                {names.slice(0, starts).map((name, i) => <polyline key={name} points={scale.points(shares.slice(0, month + 1).map((row, n): Position => [n, row[i]]))} strokeWidth={2.25} className={clsx("fill-none", LINES[i])} />)}
                <line x1={scale.x(month)} x2={scale.x(month)} y1={scale.y(0)} y2={scale.y(1)} className={DASHED_INK} />
              </Inside>
              <Key scale={scale} at={[17, 0.97]} lines={names.slice(0, starts).map((name, i) => ({ name, className: LINES[i] }))} />
            </>
          )}
        </Plot>
        <div className="space-y-3">
          <Slider label="Month" value={month} min={0} max={MONTHS} onChange={(value) => change({ month: value })} />
          <Choice label="All start as" value={String(from)} options={Object.fromEntries(names.slice(0, starts).map((name, i) => [String(i), name]))} onChange={(value) => change({ from: Number(value) })} />
          {world === "customers" && <Slider label="At risk, but paying next month" value={back} shown={`${back}%`} min={0} max={80} step={5} onChange={(value) => change({ back: value })} />}
          <table className="w-full text-center font-mono text-xs">
            <caption className="sr-only">Chance to move from the state of the row to the state of the column</caption>
            <thead><tr className="border-b border-hairline"><th scope="col" className="py-1 text-left font-sans font-semibold">from, to</th>{names.slice(0, starts).map((name) => <th key={name} scope="col" className="font-sans font-semibold">{name}</th>)}</tr></thead>
            <tbody>{names.slice(0, starts).map((name, i) => <tr key={name} className="border-b border-hairline"><th scope="row" className="py-1 text-left font-sans font-normal">{name}</th>{moves[i].slice(0, starts).map((chance, j) => <td key={j}>{fixed(chance, 2)}</td>)}</tr>)}</tbody>
          </table>
        </div>
      </Columns>
      <Facts items={names.slice(0, starts).map((name, i) => ({ label: name, value: `${fixed(1000 * now[i], 0)} people` }))} />
      <Remark>{month < 6 ? "Go on. A few months do not show it yet." : remark}</Remark>
    </Widget>
  );
}

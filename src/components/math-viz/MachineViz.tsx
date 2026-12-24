"use client";

import React, { useState } from "react";
import clsx from "clsx";
import { Slider } from "@/components/kit/Controls";
import { Columns, Facts, Remark, Widget } from "@/components/kit/Widget";
import { fixed } from "@/lib/format";
import { machine, valueRounds } from "@/lib/or/chain";

const NAMES = ["new", "good", "worn", "bad", "broken"];
const ROUNDS = 400;
const START = { round: 0, repair: 12, worse: 30, keep: 90 };
const [WIDTH, HEIGHT, FLOOR] = [420, 220, 168];

export function MachineViz() {
  const [{ round, repair, worse, keep }, set] = useState(START);
  const change = (part: Partial<typeof START>) => set({ round, repair, worse, keep, ...part });
  const rounds = valueRounds(machine(worse / 100, repair), keep / 100, ROUNDS);
  const { values, choice } = rounds[round];
  const final = rounds[ROUNDS];
  const top = Math.max(20, ...final.values);
  const right = choice.every((a, i) => a === final.choice[i]);
  const first = rounds.findIndex((_, n) => n > 0 && rounds.slice(n).every((later) => later.choice.every((a, i) => a === final.choice[i])));
  const limit = final.choice.indexOf(1);

  return (
    <Widget
      title="Run it or repair it?"
      about="A machine earns 10, 9, 7, 4 or 0 thousand USD a week, depending on its condition. Each week it may get one step worse. A repair costs money and a week, and then the machine is new. A bar shows what the machine is worth, if so many weeks are left. The thin line shows the value if it never ends."
      result={round === 0 ? "no week left" : `${round} ${round === 1 ? "week" : "weeks"} left`}
      onReset={() => set(START)}
      tries={[
        "Add one week after the other. In which round does the first repair make sense? Why not earlier?",
        "How many rounds are needed until the plan is right? And until the values are right?",
        "Change the price of a repair. Can you find a plan that repairs a good machine but runs a worn one?",
      ]}
    >
      <Columns>
        <svg viewBox={`0 0 ${WIDTH} ${HEIGHT}`} role="img" aria-label={NAMES.map((name, i) => `${name}: worth ${fixed(values[i], 1)}, ${choice[i] ? "repair" : "run"}`).join("; ")} className="mx-auto w-full max-w-[440px] select-none">
          {NAMES.map((name, i) => {
            const x = 12 + i * 82;
            const height = (Math.max(0, values[i]) / top) * 140;
            const goal = FLOOR - (Math.max(0, final.values[i]) / top) * 140;
            return (
              <g key={name}>
                <rect x={x} y={FLOOR - height} width={64} height={height} className={clsx(round > 0 && choice[i] ? "fill-[#f47230] dark:fill-[#e76624]" : "fill-[#257de0] dark:fill-[#338ced]")} />
                <line x1={x - 5} x2={x + 69} y1={goal} y2={goal} strokeWidth={1.5} className="stroke-ink" />
                <text x={x + 32} y={(FLOOR - height - goal > 24 ? FLOOR - height : goal) - 7} textAnchor="middle" className="fill-ink font-mono text-[12px] font-semibold">{fixed(values[i], 1)}</text>
                <text x={x + 32} y={FLOOR + 17} textAnchor="middle" className="fill-ink text-[12px] font-semibold">{name}</text>
                <text x={x + 32} y={FLOOR + 34} textAnchor="middle" className="fill-ink text-[12px]">{round === 0 ? "" : choice[i] ? "repair" : "run"}</text>
              </g>
            );
          })}
          <line x1={4} x2={WIDTH - 4} y1={FLOOR} y2={FLOOR} strokeWidth={1.5} className="stroke-ink" />
        </svg>
        <div className="space-y-3">
          <Slider label="Weeks left" value={round} min={0} max={60} onChange={(value) => change({ round: value })} />
          <Slider label="Price of a repair" value={repair} min={0} max={60} step={2} onChange={(value) => change({ repair: value })} />
          <Slider label="Chance to get worse" value={worse} shown={`${worse}%`} min={5} max={80} step={5} onChange={(value) => change({ worse: value })} />
          <Slider label="Worth of money one week later" value={keep} shown={`${keep}%`} min={50} max={95} step={5} onChange={(value) => change({ keep: value })} />
        </div>
      </Columns>
      <Facts items={[
        { label: "Plan if it never ends", value: limit < 0 ? "never repair" : `repair if ${NAMES[limit]}${limit < 4 ? " or worse" : ""}` },
        { label: "Plan is right from", value: first < 0 ? "week 0" : `${first} ${first === 1 ? "week" : "weeks"} left` },
      ]} />
      <Remark>{round === 0 ? "With no week left, nothing has a value." : right ? "The plan for this week is already the plan for a machine that runs forever. The bars still grow toward the lines." : "Close to the end, a repair does not pay back anymore. So the plan with few weeks left is different."}</Remark>
    </Widget>
  );
}

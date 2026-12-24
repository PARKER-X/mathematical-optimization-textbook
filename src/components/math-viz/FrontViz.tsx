"use client";

import React, { useState } from "react";
import clsx from "clsx";
import { Choice, Slider } from "@/components/kit/Controls";
import { DASHED_INK, HALO, Inside, ORANGE, Plot } from "@/components/kit/Plot";
import { Columns, Facts, Remark, Widget } from "@/components/kit/Widget";
import { fixed } from "@/lib/format";
import { byLimit, byWeight, front, type Plan } from "@/lib/or/rivals";

const PLANS: Plan[] = [[10, 100], [18, 82], [30, 40], [22, 90], [45, 28], [60, 22], [38, 60], [26, 70]];
const NAMES = "ABCDEFGH";
const FRONT = front(PLANS);
const START = { way: "weight" as "weight" | "limit", weight: 60, limit: 40, seen: [] as number[] };

export function FrontViz() {
  const [state, set] = useState(START);
  const { way, weight, limit, seen } = state;
  const w = weight / 100;
  const pick = way === "weight" ? byWeight(PLANS, w) : byLimit(PLANS, limit);
  const change = (part: Partial<typeof START>) => {
    const next = { ...state, ...part };
    const found = next.way === "weight" ? byWeight(PLANS, next.weight / 100) : byLimit(PLANS, next.limit);
    const before = next.way === way ? seen : [];
    set({ ...next, seen: found === null || before.includes(found) ? before : [...before, found] });
  };
  const all = pick === null || seen.includes(pick) ? seen : [...seen, pick];
  const score = pick === null ? 0 : w * PLANS[pick][0] + (1 - w) * PLANS[pick][1];

  return (
    <Widget
      title="Which plans can you find?"
      about="Eight ways to run an online service. Each has a response time and a cost, and both should be small. Choose with a weight for time against cost, or with a limit on the time."
      result={pick === null ? "no plan" : `plan ${NAMES[pick]}`}
      onReset={() => set(START)}
      tries={[
        "Move the weight from one end to the other. Which plans are picked? Which are never picked?",
        "D and G are hollow. Why would nobody want them, whatever they prefer?",
        "Now use the limit. Can you find B and H? Explain with the dashed line why no weight finds them.",
      ]}
    >
      <Choice label="Choose with" value={way} options={{ weight: "a weight", limit: "a limit" }} onChange={(value) => change({ way: value })} />
      <Columns>
        <Plot x={[0, 70]} y={[0, 110]} names={["milliseconds", "USD an hour"]} height={260} label={PLANS.map(([time, cost], i) => `${NAMES[i]}: ${time} ms, ${cost} USD`).join("; ")}>
          {(scale) => (
            <>
              <Inside scale={scale}>
                {way === "limit" ? (
                  <line x1={scale.x(limit)} x2={scale.x(limit)} y1={scale.y(0)} y2={scale.y(110)} className={DASHED_INK} />
                ) : w === 1 ? (
                  <line x1={scale.x(score)} x2={scale.x(score)} y1={scale.y(0)} y2={scale.y(110)} className={DASHED_INK} />
                ) : (
                  <line x1={scale.x(0)} x2={scale.x(70)} y1={scale.y(score / (1 - w))} y2={scale.y((score - w * 70) / (1 - w))} className={DASHED_INK} />
                )}
              </Inside>
              {PLANS.map(([time, cost], i) => (
                <g key={i}>
                  {i === pick && <circle cx={scale.x(time)} cy={scale.y(cost)} r={11} strokeWidth={2.5} className={clsx("fill-none", ORANGE)} />}
                  <circle cx={scale.x(time)} cy={scale.y(cost)} r={5.5} strokeWidth={2} className={FRONT.includes(i) ? "fill-[#257de0] stroke-surface dark:fill-[#338ced]" : "fill-surface stroke-ink"} />
                  <text x={scale.x(time) + (i === 1 ? -13 : 13)} y={scale.y(cost) + (i === 1 ? 12 : -5)} textAnchor={i === 1 ? "end" : "start"} className={clsx("fill-ink font-mono text-[12px] font-semibold", HALO)}>{NAMES[i]}</text>
                </g>
              ))}
            </>
          )}
        </Plot>
        <div className="space-y-3">
          {way === "weight" ? (
            <Slider label="Weight of time against cost" value={weight} shown={`${weight}% to ${100 - weight}%`} min={0} max={100} onChange={(value) => change({ weight: value })} />
          ) : (
            <Slider label="Time at most" value={limit} shown={`${limit} ms`} min={5} max={70} onChange={(value) => change({ limit: value })} />
          )}
          <Facts items={[
            { label: "Picked", value: pick === null ? "nothing is that fast" : `${NAMES[pick]}: ${PLANS[pick][0]} ms, ${PLANS[pick][1]} USD` },
            { label: "Found so far", value: all.map((i) => NAMES[i]).sort().join(" ") || "none" },
            ...(way === "weight" ? [{ label: "Weighted sum", value: fixed(score, 1) }] : []),
          ]} />
          <Remark>{way === "weight" ? "All points on the dashed line have the same weighted sum. No plan lies below it, on the side of small numbers. So only a plan on the outside can be picked." : "The cheapest plan to the left of the line. Move the line, and each good plan gets its turn."}</Remark>
        </div>
      </Columns>
    </Widget>
  );
}

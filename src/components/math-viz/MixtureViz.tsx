"use client";

import React, { useState } from "react";
import { Slider } from "@/components/kit/Controls";
import { BLUE, BLUE_AREA, Dot, HALO, Plot, type Position } from "@/components/kit/Plot";
import { Columns, Remark, Widget } from "@/components/kit/Widget";

const PLANS: { name: string; at: Position }[] = [
  { name: "A", at: [1, 1] }, { name: "B", at: [9, 2] }, { name: "C", at: [8, 8] }, { name: "D", at: [2, 9] }, { name: "E", at: [5, 5] },
];
const START = [1, 1, 0, 0, 0];

/** The reader mixes five plans. The mixture never leaves the hull of the outer four. */
export function MixtureViz() {
  const [parts, setParts] = useState(START);
  const total = parts.reduce((a, b) => a + b, 0);
  const mix = total > 0 ? ([0, 1].map((axis) => parts.reduce((sum, part, i) => sum + part * PLANS[i].at[axis], 0) / total) as Position) : null;
  const used = PLANS.filter((_, i) => parts[i] > 0);
  const show = (n: number) => String(Number(n.toFixed(2)));

  return (
    <Widget
      title="Mix some plans"
      about="Say how many days of the month you follow each plan. The orange point is the average plan."
      result={mix ? `(${show(mix[0])}, ${show(mix[1])})` : "no days"}
      onReset={() => setParts(START)}
      tries={[
        "Use only A and B, and change the days. The average moves along the straight line between them.",
        "Add C. Now every point of a triangle is possible.",
        "Try to leave the shaded area. It cannot be done, whatever you choose.",
        "Use only E. Then find days for A to D that give the same point without E.",
      ]}
    >
      <Columns>
        <Plot x={[0, 10]} y={[0, 10]} names={["x₁", "x₂"]} label={mix ? `The average plan is (${show(mix[0])}, ${show(mix[1])}).` : "No plan is used."} height={330}>
          {(scale) => (
            <>
              <polygon points={scale.points(PLANS.slice(0, 4).map(({ at }) => at))} strokeWidth={1.5} className={`${BLUE_AREA} ${BLUE}`} />
              {mix && used.map(({ name, at }) => <polyline key={name} points={scale.points([at, mix])} className="fill-none stroke-ink" strokeDasharray="2 3" />)}
              {PLANS.map(({ name, at }) => (
                <g key={name}>
                  <circle cx={scale.x(at[0])} cy={scale.y(at[1])} r={4} strokeWidth={1.5} className="fill-surface stroke-ink" />
                  <text x={scale.x(at[0]) + (at[0] > 5 ? 12 : -12)} y={scale.y(at[1]) + 4} textAnchor="middle" className={`fill-ink text-[12px] font-semibold ${HALO}`}>{name}</text>
                </g>
              ))}
              {mix && <Dot scale={scale} at={mix} />}
            </>
          )}
        </Plot>
        <div className="space-y-2">
          {PLANS.map(({ name, at }, i) => (
            <Slider key={name} label={`Plan ${name}, ${at[0]} and ${at[1]} a day`} value={parts[i]} shown={`${parts[i]} ${parts[i] === 1 ? "day" : "days"}`} min={0} max={6} onChange={(n) => setParts(parts.map((old, k) => (k === i ? n : old)))} />
          ))}
        </div>
      </Columns>
      <Remark>
        {!mix
          ? "Give at least one plan a day."
          : `The weights are ${used.map(({ name }) => `${show(parts[PLANS.findIndex((plan) => plan.name === name)] / total)} for ${name}`).join(", ")}. They are not negative and add up to 1, up to rounding.`}
      </Remark>
    </Widget>
  );
}

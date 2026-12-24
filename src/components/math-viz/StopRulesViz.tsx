"use client";

import React, { useState } from "react";
import { Choice, Slider } from "@/components/kit/Controls";
import { BLUE, Key, ORANGE, Plot, type Position } from "@/components/kit/Plot";
import { Columns, Facts, Remark, Widget } from "@/components/kit/Widget";
import { number, usd } from "@/lib/format";
import { runUntil, SHOPS, SITES } from "@/lib/or/stop-rules";

const GAPS = { "0": "0%", "0.02": "2%", "0.05": "5%", "0.1": "10%", "0.2": "20%" };
const START = { bigM: 1000, gap: "0" as keyof typeof GAPS, limit: 200 };
const WIDTH = 200;

/** A line that stays level until the next step. */
const stairs = (points: Position[]) => points.flatMap(([x, y], i): Position[] => (i ? [[x, points[i - 1][1]], [x, y]] : [[x, y]]));

export function StopRulesViz() {
  const [{ bigM, gap, limit }, set] = useState(START);
  const change = (part: Partial<typeof START>) => set({ bigM, gap, limit, ...part });
  const { steps, why, open } = runUntil({ bigM, gap: Number(gap), limit });
  const last = steps[steps.length - 1];
  const left = (last.plan - last.bound) / last.plan;
  const words = {
    proof: "The bound has reached the plan. No other choice of sites is cheaper, and that is proved.",
    gap: `The search stopped because you said that ${GAPS[gap]} is close enough. The plan may be the best one, but nobody knows.`,
    steps: "The steps ran out. You have a plan and a bound. Look at the gap before you use the plan.",
  };

  return (
    <Widget
      title="When should the solver stop?"
      about={`Which of ${SITES} sites should open to serve ${SHOPS} shops? Each step solves one relaxation. The upper line is the cost of the best plan so far. The lower line is a cost that no plan can beat.`}
      result={`Gap ${(left * 100).toFixed(1)}%`}
      onReset={() => set(START)}
      tries={[
        "After how many steps does the best plan appear? And how many more does the proof need?",
        "Move M from 1,000 down to 16, the smallest value that is allowed here. What happens to the start of the lower line, and to the number of steps?",
        "Allow a gap of 20%. How many steps does that save, and how much more does the plan cost?",
      ]}
    >
      <Columns>
        <Plot x={[0, WIDTH]} y={[250, 560]} names={["steps", "cost in USD"]} height={300} label={`After ${steps.length} steps the best plan costs ${last.plan} dollars and the bound is ${last.bound.toFixed(1)}.`}>
          {(scale) => {
            const path = (key: "plan" | "bound") => stairs(steps.map((step, i): Position => [i + 1, step[key]])).map(([x, y]) => `${scale.x(x)},${scale.y(y)}`).join(" ");
            const end = scale.x(steps.length);
            return (
              <>
                <polygon points={`${path("plan")} ${path("bound").split(" ").reverse().join(" ")}`} className="fill-ink opacity-10" />
                <polyline points={path("plan")} fill="none" strokeWidth={2.5} className={ORANGE} />
                <polyline points={path("bound")} fill="none" strokeWidth={2.5} className={BLUE} />
                <line x1={end} x2={end} y1={scale.y(250)} y2={scale.y(560)} strokeWidth={1.5} className="stroke-ink opacity-40" strokeDasharray="4 4" />
                <Key scale={scale} at={[105, 320]} lines={[{ name: "best plan so far", className: ORANGE }, { name: "bound", className: BLUE }]} />
              </>
            );
          }}
        </Plot>
        <div className="space-y-3">
          <Slider label="M in “shops served ≤ M · open”" value={bigM} shown={number(bigM)} min={16} max={1000} step={4} onChange={(value) => change({ bigM: value })} />
          <Choice label="Stop when the gap is at most" value={gap} options={GAPS} onChange={(value) => change({ gap: value })} />
          <Slider label="Stop after this many steps" value={limit} shown={String(limit)} min={5} max={WIDTH} step={5} onChange={(value) => change({ limit: value })} />
          <Facts items={[
            { label: "Best plan", value: usd(last.plan), note: `opens the sites ${open.map((w) => w + 1).join(", ")}` },
            { label: "Bound", value: usd(Math.round(last.bound * 10) / 10), note: "no plan can cost less" },
            { label: "Steps", value: String(steps.length), note: why === "proof" ? "until the proof" : "then it stopped" },
          ]} />
        </div>
      </Columns>
      <Remark>{words[why]}</Remark>
    </Widget>
  );
}

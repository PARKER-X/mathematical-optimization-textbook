"use client";

import React, { useState } from "react";
import clsx from "clsx";
import { Slider } from "@/components/kit/Controls";
import { Dot, Inside, ORANGE, Plot, type Position } from "@/components/kit/Plot";
import { Columns, Remark, Widget } from "@/components/kit/Widget";
import { gradientDescent, halving, momentum, newton, type Vector } from "@/lib/or/smooth";

const LIMIT = 400;
const GOAL = 1e-6;
const START = { ratio: 10, height: 1, steps: 8, name: "fixed" as Name };

/** The names of the methods, and their points on ½x² + ½ratio·y² */
const METHODS = {
  fixed: { label: "Fixed step", note: "1 / largest bend" },
  exact: { label: "Best step each time", note: "exact line search" },
  halving: { label: "Try 1, then halve", note: "backtracking" },
  momentum: { label: "With momentum", note: "keeps a part of the last move" },
  newton: { label: "Newton", note: "uses all bends" },
};
type Name = keyof typeof METHODS;

function race(ratio: number, from: Vector): Record<Name, Vector[]> {
  const f = ([x, y]: Vector) => 0.5 * x * x + 0.5 * ratio * y * y;
  const slope = ([x, y]: Vector) => [x, ratio * y];
  const root = Math.sqrt(ratio);
  const best = (_: Vector, [a, b]: Vector) => (a * a + b * b > 0 ? (a * a + b * b) / (a * a + ratio * b * b) : 0);
  return {
    fixed: gradientDescent(slope, from, 1 / ratio, LIMIT),
    exact: gradientDescent(slope, from, best, LIMIT),
    halving: gradientDescent(slope, from, halving(f), LIMIT),
    momentum: momentum(slope, from, 4 / (1 + root) ** 2, ((root - 1) / (root + 1)) ** 2, LIMIT),
    newton: newton(slope, () => [[1, 0], [0, ratio]], from, LIMIT),
  };
}

export function DescentRaceViz() {
  const [{ ratio, height, steps, name }, set] = useState(START);
  const change = (part: Partial<typeof START>) => set((old) => ({ ...old, ...part }));
  const from: Vector = [4, height];
  const paths = race(ratio, from);
  const f = ([x, y]: Vector) => 0.5 * x * x + 0.5 * ratio * y * y;
  const top = f(from);
  const needed = (path: Vector[]) => path.findIndex((x) => f(x) <= GOAL * top);
  const path = paths[name].slice(0, steps + 1);
  const left = (100 * f(path.at(-1)!)) / top;
  const percent = (value: number) => (value < 1e-4 ? "0" : value < 0.01 ? "< 0.01" : value.toFixed(2)) + " %";

  return (
    <Widget
      title="Five ways down one valley"
      about="All start at the same point and look for the lowest point of f = ½x² + ½κy². The number κ says how many times more the valley bends across than along."
      result={`${METHODS[name].label}: ${percent(left)} of the height left`}
      onReset={() => set(START)}
      tries={[
        "Set κ to 1. The valley is a round bowl, and every method is fast.",
        "Raise κ to 50 and compare the last column. The fixed step gets slower with κ, momentum only with its square root.",
        "Draw the best step each time, with κ = 50. From the start at 1.0 it is fast. Now lower the start to 0.1 and look again. It depends on luck.",
      ]}
    >
      <Columns>
        <Plot x={[-4.6, 4.6]} y={[-1.6, 1.6]} names={["x", "y"]} height={250} label={`The path of ${METHODS[name].label} after ${steps} steps. ${percent(left)} of the height is left.`}>
          {(scale) => (
            <>
              <Inside scale={scale}>
                {[0.03, 0.15, 0.4, 1].map((share) => (
                  <ellipse key={share} cx={scale.x(0)} cy={scale.y(0)} rx={scale.x(Math.sqrt(2 * share * top)) - scale.x(0)} ry={scale.y(0) - scale.y(Math.sqrt((2 * share * top) / ratio))} strokeDasharray="3 3" strokeOpacity={0.6} className="fill-none stroke-muted" />
                ))}
                <polyline points={scale.points(path as Position[])} strokeWidth={2} className={`fill-none ${ORANGE}`} />
                {path.slice(1, -1).map(([x, y], i) => <circle key={i} cx={scale.x(x)} cy={scale.y(y)} r={3} strokeWidth={1.5} className={`fill-surface ${ORANGE}`} />)}
              </Inside>
              <Dot scale={scale} at={from as Position} label="start" open />
              <Dot scale={scale} at={path.at(-1) as Position} />
            </>
          )}
        </Plot>
        <div className="space-y-3">
          <Slider label="Ratio of the bends κ" value={ratio} min={1} max={50} onChange={(value) => change({ ratio: value })} />
          <Slider label="Height y of the start" value={height} shown={height.toFixed(1)} min={0.1} max={1.5} step={0.1} onChange={(value) => change({ height: Number(value.toFixed(1)) })} />
          <Slider label="Steps drawn" value={steps} min={1} max={40} onChange={(value) => change({ steps: value })} />
        </div>
      </Columns>
      <div className="mt-4 overflow-x-auto">
        <table className="w-full text-left text-xs text-ink">
          <thead className="text-muted">
            <tr><th className="py-1 pr-3 font-medium">Draw</th><th className="py-1 pr-3 text-right font-medium">Height left after {steps}</th><th className="py-1 text-right font-medium">Steps to a millionth</th></tr>
          </thead>
          <tbody>
            {(Object.keys(METHODS) as Name[]).map((one) => (
              <tr key={one} className={clsx("border-t border-hairline", one === name && "bg-[#f47230]/15 dark:bg-[#e76624]/20")}>
                <td className="py-1 pr-3">
                  <label className="flex cursor-pointer items-center gap-2 py-1">
                    <input type="radio" name="descent-race" checked={one === name} onChange={() => change({ name: one })} className="accent-current" />
                    <span>{METHODS[one].label} <span className="block text-muted sm:inline">{METHODS[one].note}</span></span>
                  </label>
                </td>
                <td className="py-1 pr-3 text-right font-mono">{percent((100 * f(paths[one][Math.min(steps, LIMIT)])) / top)}</td>
                <td className="py-1 text-right font-mono">{needed(paths[one])}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <Remark>
        {name === "newton" ? "On a quadratic function one Newton step is exact, whatever κ is. The price is that all second derivatives must be known and a linear system must be solved."
          : ratio === 1 ? "With κ = 1 the slope points straight at the lowest point."
          : name === "momentum" ? "The last move is partly repeated. Across the valley such moves cancel, along the valley they add up."
          : name === "exact" ? "The best step in one direction is greedy. It stops at the lowest point of this line, and the next step leaves at a right angle."
          : name === "halving" ? "The rule accepts steps that are too long for the steep direction, so the path swings. It needs no knowledge about the bends."
          : "The step must be short because of the steep direction. Along the flat one it is then far too short."}
      </Remark>
    </Widget>
  );
}

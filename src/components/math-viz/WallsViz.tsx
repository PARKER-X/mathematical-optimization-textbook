"use client";

import React, { useMemo, useState } from "react";
import clsx from "clsx";
import { Choice, Slider } from "@/components/kit/Controls";
import { BLUE, BLUE_AREA, DASHED_INK, Dot, Inside, Key, ORANGE, ORANGE_FILL, Plot, type Position } from "@/components/kit/Plot";
import { Columns, Facts, Remark, Widget } from "@/components/kit/Widget";
import { fixed } from "@/lib/format";
import { approach, goalOf, limitOf, type Method, type WalledBowl } from "@/lib/or/walls";

const METHODS: Record<Method, { name: string; says: string }> = {
  penalty: { name: "Penalty", says: "The wall is a spring. Each round makes the spring stiffer, and the plan comes back from outside, but never quite to the wall." },
  price: { name: "Learned price", says: "The spring keeps its strength. Each round adds the push of the spring to a price, and the price does the work." },
  barrier: { name: "Barrier", says: "The wall pushes from a distance. Each round makes the push weaker, and the plan comes closer from inside." },
  models: { name: "Straight models", says: "Each round replaces the wall by a straight line and the goal by a bowl, and jumps to the best point of this picture." },
};
const RATES = [2, 5, 10, 30, 100];
const START = { method: "penalty" as Method, wish: "outside" as "outside" | "inside", rate: 2, round: 1 };
const ORIGIN: Position = [0, 0];

export function WallsViz() {
  const [{ method, wish, rate, round }, set] = useState(START);
  const problem = useMemo((): WalledBowl => ({ wish: wish === "outside" ? [3, 2] : [1, 0.5], weights: [1, 2], radius: 2 }), [wish]);
  const paths = useMemo(() => {
    const names = Object.keys(METHODS) as Method[];
    return Object.fromEntries(names.map((name) => [name, approach(problem, name, ORIGIN, RATES[rate], 8)])) as Record<Method, ReturnType<typeof approach>>;
  }, [problem, rate]);
  const [goal, limit] = [goalOf(problem), limitOf(problem)];
  const target = paths.models.at(-1)!.at;
  const after = (name: Method) => paths[name][Math.min(round, paths[name].length - 1)];
  const now = after(method);
  const path = paths[method].slice(0, round + 1);
  const ring = (center: Position, a: number, b: number) => Array.from({ length: 97 }, (_, i): Position => {
    const angle = (i / 96) * 2 * Math.PI;
    return [center[0] + a * Math.cos(angle), center[1] + b * Math.sin(angle)];
  });
  const level = goal(now.at);
  const change = (part: Partial<typeof START>) => set({ method, wish, rate, round, ...part });

  return (
    <Widget
      title="Four ways to a wall"
      about="Minimize (x − 3)² + 2(y − 2)² inside a circle of radius 2. Every method starts in the middle. A round is one answer of the method."
      result={limit(now.at) > 1e-4 ? "outside" : "allowed"}
      onReset={() => set(START)}
      tries={[
        "Move the round from 1 to 8 for each method. Which one is outside on the way, and which one never is?",
        "Take a factor of 100. The penalty needs fewer rounds, but each one costs more steps.",
        "Put the wish inside the circle. Now the wall does not matter. Three methods find that out at once, and one is pushed around anyway.",
      ]}
    >
      <Columns>
        <Plot x={[-2.4, 3.6]} y={[-2.2, 2.3]} names={["x", "y"]} height={330} label={`After ${round} rounds, the method ${METHODS[method].name} is at (${fixed(now.at[0], 3)}, ${fixed(now.at[1], 3)}). The best allowed point is (${fixed(target[0], 3)}, ${fixed(target[1], 3)}).`}>
          {(scale) => (
            <>
              <Inside scale={scale}>
                <polygon points={scale.points(ring(ORIGIN, 2, 2))} strokeWidth={2} className={clsx(BLUE_AREA, BLUE)} />
                {level > 1e-3 && <polygon points={scale.points(ring(problem.wish, Math.sqrt(level), Math.sqrt(level / 2)))} strokeWidth={1.25} className={clsx("fill-none", DASHED_INK)} />}
                <polyline points={scale.points(path.map(({ at }) => at))} strokeWidth={1.75} className={clsx("fill-none", ORANGE)} />
                {path.map(({ at }, i) => <circle key={i} cx={scale.x(at[0])} cy={scale.y(at[1])} r={3.5} className={ORANGE_FILL} />)}
              </Inside>
              <Dot scale={scale} at={problem.wish} label="wish" open />
              <Dot scale={scale} at={now.at} label={`round ${Math.min(round, paths[method].length - 1)}`} below />
              <Key scale={scale} at={[-2.25, -1.75]} lines={[{ name: "wall", className: BLUE }, { name: "same cost", className: DASHED_INK }]} />
            </>
          )}
        </Plot>
        <div className="space-y-3">
          <Choice label="Method" value={method} options={Object.fromEntries(Object.entries(METHODS).map(([key, { name }]) => [key, name])) as Record<Method, string>} onChange={(value) => change({ method: value })} />
          <Slider label="Round" value={round} shown={String(round)} min={0} max={8} step={1} onChange={(value) => change({ round: value })} />
          <Slider label="Factor from round to round" value={rate} shown={String(RATES[rate])} min={0} max={RATES.length - 1} step={1} onChange={(value) => change({ rate: value })} />
          <Choice label="The wish lies" value={wish} options={{ outside: "outside", inside: "inside" }} onChange={(value) => change({ wish: value })} />
          <Facts items={[
            { label: "Outside the wall by", value: fixed(Math.max(0, limit(now.at)), 4) },
            { label: "Price of the limit", value: fixed(now.price, 3) },
          ]} />
        </div>
      </Columns>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <caption className="sr-only">All four methods after the chosen round</caption>
          <thead>
            <tr className="border-b border-hairline text-left">
              {["Method", "Outside by", "Distance to the best", "Steps so far"].map((head) => <th key={head} scope="col" className="py-1.5 pr-3 font-semibold">{head}</th>)}
            </tr>
          </thead>
          <tbody>
            {(Object.keys(METHODS) as Method[]).map((name) => {
              const { at, work } = after(name);
              return (
                <tr key={name} className={clsx("border-b border-hairline", name === method && "bg-[#f47230]/15 dark:bg-[#e76624]/20")}>
                  <th scope="row" className="py-1.5 pr-3 text-left font-medium">{METHODS[name].name}</th>
                  <td className="pr-3 font-mono">{fixed(Math.max(0, limit(at)), 4)}</td>
                  <td className="pr-3 font-mono">{fixed(Math.hypot(at[0] - target[0], at[1] - target[1]), 4)}</td>
                  <td className="font-mono">{work}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <Remark>{METHODS[method].says}</Remark>
    </Widget>
  );
}

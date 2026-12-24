"use client";

import React, { useState } from "react";
import clsx from "clsx";
import { Slider } from "@/components/kit/Controls";
import { BLUE, DASHED_INK, Dot, Inside, Key, ORANGE, Plot, type Position } from "@/components/kit/Plot";
import { Columns, Facts, Remark, Widget } from "@/components/kit/Widget";
import { fixed } from "@/lib/format";
import { below, guesses, later, type Plant } from "@/lib/or/decompose";

const START = { build: 2, round: 0 };
const XS = Array.from({ length: 101 }, (_, i) => i / 10);

export function GuessViz() {
  const [{ build, round }, set] = useState(START);
  const plant: Plant = { build, make: 1, buy: 6, futures: [3, 5, 9], most: 10 };
  const steps = guesses(plant);
  const at = Math.min(round, steps.length - 1);
  const now = steps[at];
  const best = Math.min(...steps.slice(0, at + 1).map(({ cost }) => cost));
  const line = (f: (x: number) => number) => XS.map((x): Position => [x, f(x)]);
  const newest = later(plant, now.x).cut;
  const done = now.cost - now.atLeast < 1e-9;

  return (
    <Widget
      title="Learn the future line by line"
      about={`You build a plant of size x for ${build} USD per unit. Later, 3, 5 or 9 units are needed, each with the same chance. A unit from the plant costs 1 USD, and a unit from elsewhere costs 6. The master does not know the later cost. It only knows the lines.`}
      result={done ? "proved" : `gap ${fixed(best - now.atLeast, 2)}`}
      onReset={() => set(START)}
      tries={[
        "Go round by round. Where does the master guess, and what does it learn there?",
        "The black curve has three corners. How many lines did the master need to know the best size?",
        "Change the price of building. The best size jumps between the three demands. Can you say why?",
      ]}
    >
      <Columns>
        <Plot x={[0, 10]} y={[0, 40]} names={["size x", "USD"]} height={300} label={`Round ${at + 1}. The master guesses the size ${fixed(now.x, 2)} and hopes for ${fixed(now.atLeast, 2)} USD. The real cost is ${fixed(now.cost, 2)} USD.`}>
          {(scale) => (
            <>
              <Inside scale={scale}>
                {!done && <polyline points={scale.points(line((x) => build * x + newest.start + newest.slope * x))} strokeWidth={1.5} className={clsx("fill-none", DASHED_INK)} />}
                <polyline points={scale.points(line((x) => build * x + later(plant, x).cost))} strokeWidth={2.25} className="fill-none stroke-ink" />
                <polyline points={scale.points(line((x) => build * x + below(now.cuts, x)))} strokeWidth={2.25} className={clsx("fill-none", BLUE)} />
                <line x1={scale.x(now.x)} x2={scale.x(now.x)} y1={scale.y(now.atLeast)} y2={scale.y(now.cost)} strokeWidth={2} className={ORANGE} />
              </Inside>
              <Dot scale={scale} at={[now.x, now.atLeast]} label="guess" below open />
              <Dot scale={scale} at={[now.x, now.cost]} label="truth" />
              <Key scale={scale} at={[4.6, 38.5]} lines={[{ name: "real cost", className: "stroke-ink" }, { name: "what the master knows", className: BLUE }, ...(done ? [] : [{ name: "the new line", className: DASHED_INK }])]} />
            </>
          )}
        </Plot>
        <div className="space-y-3">
          <Slider label="Round" value={at + 1} shown={`${at + 1} of ${steps.length}`} min={1} max={steps.length} step={1} onChange={(value) => set({ build, round: value - 1 })} />
          <Slider label="Price of building, per unit" value={build} shown={`${build} USD`} min={1} max={5} step={1} onChange={(value) => set({ build: value, round: 0 })} />
          <Facts items={[
            { label: "Size", value: fixed(now.x, 2) },
            { label: "At least", value: `${fixed(now.atLeast, 2)} USD` },
            { label: "Best so far", value: `${fixed(best, 2)} USD` },
          ]} />
          <Remark>{done ? "Guess and truth are equal. The lines are below the curve everywhere, so no size can be cheaper." : "The master is too hopeful, because its lines lie below the curve. The new line touches the curve at the guess, so this mistake cannot happen again."}</Remark>
        </div>
      </Columns>
    </Widget>
  );
}

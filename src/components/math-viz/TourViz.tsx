"use client";

import React, { useMemo, useState } from "react";
import clsx from "clsx";
import { button, Choice, Slider } from "@/components/kit/Controls";
import { BLUE, DASHED_INK, Dot, Inside, Note, Plot, type Position } from "@/components/kit/Plot";
import { Columns, Facts, Remark, Widget } from "@/components/kit/Widget";
import { fixed, number } from "@/lib/format";
import { type Method, searchTour, SHORTEST, STOPS } from "@/lib/or/tours";

const TRIES = 20000;
const RUNS = 20;
const START = { method: "better" as Method, at: 0, seed: 1, hot: 10 };
const gap = (length: number) => Math.max(0, 100 * (length / SHORTEST - 1));

export function TourViz() {
  const [{ method, at, seed, hot }, set] = useState(START);
  const change = (part: Partial<typeof START>) => set({ method, at, seed, hot, ...part });
  const runs = useMemo(() => Array.from({ length: RUNS }, (_, i) => searchTour(method, i + 1, TRIES, hot)), [method, hot]);
  const moments = runs[seed - 1];
  const now = moments[at];
  const ends = runs.map((run) => gap(run[100].length));
  const top = Math.max(500, 100 * Math.ceil(Math.max(...moments.map(({ length }) => length)) / 100));
  const done = at === 100;

  return (
    <Widget
      title="A shorter way around"
      about="A van visits 40 places and returns. It starts with the simple rule “always go to the nearest place”. Then a method changes the tour, with 20,000 tries for each method. The shortest tour is known: 386.23."
      result={`${fixed(gap(now.length), 1)}% too long`}
      onReset={() => set(START)}
      tries={[
        "Let “only better” run to the end, then look at a few other runs. When does it stop getting better, and does it always stop at the same length?",
        "Annealing makes the tour worse at first. Watch the line. Why is this allowed, and what do you get for it?",
        "Set the heat very low, then very high. Which method does annealing turn into at the low end?",
      ]}
    >
      <Choice label="Method" value={method} options={{ better: "only better", anneal: "annealing", rebuild: "take out, put back" }} onChange={(value) => set({ ...START, method: value })} />
      <Columns>
        <svg viewBox="-2 -2 100 66" role="img" aria-label={`A tour of length ${fixed(now.length, 1)} through 40 places`} className="mx-auto w-full max-w-[440px]">
          <polygon points={now.tour.map((i) => STOPS[i].join(",")).join(" ")} strokeWidth={0.7} strokeLinejoin="round" className={clsx("fill-none", BLUE)} />
          {STOPS.map(([x, y], i) => <circle key={i} cx={x} cy={y} r={1.3} strokeWidth={0.4} className="fill-ink stroke-surface" />)}
        </svg>
        <Plot x={[0, 20]} y={[350, top]} names={["thousand tries", "length"]} height={250} label={`The length after ${number(now.tries)} tries is ${fixed(now.length, 1)}.`}>
          {(scale) => (
            <>
              <Inside scale={scale}>
                <line x1={scale.x(0)} x2={scale.x(20)} y1={scale.y(SHORTEST)} y2={scale.y(SHORTEST)} className={DASHED_INK} />
                <polyline points={scale.points(moments.slice(0, at + 1).map(({ tries, length }): Position => [tries / 1000, length]))} strokeWidth={2} strokeLinejoin="round" className={clsx("fill-none", BLUE)} />
              </Inside>
              <Note scale={scale} at={[19.6, SHORTEST - (top - 350) * 0.07]} anchor="end">shortest tour</Note>
              <Dot scale={scale} at={[now.tries / 1000, now.length]} label={fixed(now.length, 0)} />
            </>
          )}
        </Plot>
      </Columns>
      <Columns>
        <div className="space-y-3">
          <Slider label="Tries so far" value={at} shown={number(now.tries)} min={0} max={100} onChange={(value) => change({ at: value })} />
          {method === "anneal" && <Slider label="Heat at the start" value={hot} shown={fixed(hot, 0)} min={1} max={60} onChange={(value) => change({ hot: value })} />}
          <div className="flex flex-wrap gap-1.5">
            <button type="button" className={button} onClick={() => change({ at: 100 })}>Run to the end</button>
            <button type="button" className={button} onClick={() => change({ seed: (seed % RUNS) + 1, at: 100 })}>Another run</button>
          </div>
        </div>
        <Facts items={[
          { label: "This run", value: `number ${seed} of ${RUNS}` },
          { label: "At its end", value: done ? `${fixed(ends[seed - 1], 1)}% too long` : "?" },
          { label: `Average of all ${RUNS} runs`, value: `${fixed(ends.reduce((sum, end) => sum + end, 0) / RUNS, 1)}%` },
          { label: "Best and worst run", value: `${fixed(Math.min(...ends), 1)}% and ${fixed(Math.max(...ends), 1)}%` },
        ]} />
      </Columns>
      <Remark>
        {at === 0
          ? "The first tour has long ways where the van had to return for a place that it left out."
          : method === "better"
            ? "It turns a part of the tour around, and keeps this only if the tour gets shorter. At some point no single turn helps."
            : method === "anneal"
              ? "While it is hot, it also accepts longer tours. It cools down slowly and then settles."
              : "It takes 8 neighbors out and puts each one back where it costs least. This changes a whole part of the town at once."}
      </Remark>
    </Widget>
  );
}

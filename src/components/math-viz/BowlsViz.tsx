"use client";

import React, { useMemo, useState } from "react";
import clsx from "clsx";
import { button, Choice, Slider } from "@/components/kit/Controls";
import { BLUE, BLUE_AREA, DASHED_INK, Dot, Inside, Key, ORANGE, Plot, type Position } from "@/components/kit/Plot";
import { Columns, Facts, Remark, Widget } from "@/components/kit/Widget";
import { fixed } from "@/lib/format";
import { gradientDescent } from "@/lib/or/smooth";
import { bowl, searchValleys, type Wave } from "@/lib/or/valleys";

type Shape = "two" | "many";
const SHAPES: Record<Shape, { name: string; bend: number; height: number; speed: number }> = {
  two: { name: "Two valleys", bend: 0.12, height: 1.1, speed: 1.6 },
  many: { name: "Many valleys", bend: 0.1, height: 0.7, speed: 4 },
};
const START = { shape: "two" as Shape, tilt: 0.15, step: 0 };
const VIEW: [number, number] = [-6, 5];

export function BowlsViz() {
  const [{ shape, tilt, step }, set] = useState(START);
  const wave = useMemo((): Wave => {
    const { bend, height, speed } = SHAPES[shape];
    return {
      f: (x) => bend * x * x + tilt * x + height * Math.cos(speed * x) + 1.5,
      slope: (x) => 2 * bend * x + tilt - height * speed * Math.sin(speed * x),
      most: height * speed * speed - 2 * bend,
      from: -3.5,
      to: 3.5,
    };
  }, [shape, tilt]);
  const steps = useMemo(() => searchValleys(wave, 0.005), [wave]);
  const at = Math.min(step, steps.length - 1);
  const { open, closed, best, floor } = steps[at];
  const done = open.length === 0;
  const line = (f: (x: number) => number, from: number, to: number) => Array.from({ length: 61 }, (_, i): Position => {
    const x = from + (i / 60) * (to - from);
    return [x, f(x)];
  });
  const downhill = gradientDescent(([x]) => [wave.slope(x)], [0.5], 0.03, 2000).at(-1)![0];

  return (
    <Widget
      title="Bowls below a wavy curve"
      about="Each box has a bowl that never lies above the curve. The lowest point of a bowl is easy to find, and nothing in its box is lower."
      result={done ? "proved" : `gap ${(best.value - floor).toFixed(2)}`}
      onReset={() => set(START)}
      tries={[
        "Press “Split” a few times. Shorter boxes have bowls that fit better, and the floor rises.",
        "Watch the gray parts. There the bowl is higher than the best point so far, so nobody has to look at them again.",
        "Set the tilt to 0. Both valleys are equally deep now, and the proof has to work on both sides.",
      ]}
    >
      <Columns>
        <Plot x={[-3.5, 3.5]} y={VIEW} names={["x", "value"]} height={340} label={`A wavy curve with ${open.length} open boxes. The best point so far is at x = ${fixed(best.x, 2)} with the value ${fixed(best.value, 2)}. Nothing is below ${fixed(floor, 2)}.`}>
          {(scale) => (
            <>
              <Inside scale={scale}>
                {closed.map(({ low, high }) => <rect key={low} x={scale.x(low)} width={Math.max(0, scale.x(high) - scale.x(low))} y={scale.y(VIEW[1])} height={scale.y(VIEW[0]) - scale.y(VIEW[1])} className="fill-ink opacity-10" />)}
                {open.map(({ low, high }, i) => i === 0 && <rect key={low} x={scale.x(low)} width={Math.max(0, scale.x(high) - scale.x(low))} y={scale.y(VIEW[1])} height={scale.y(VIEW[0]) - scale.y(VIEW[1])} className={BLUE_AREA} />)}
                <polyline points={scale.points(Array.from({ length: 241 }, (_, i): Position => [-3.5 + (i / 240) * 7, wave.f(-3.5 + (i / 240) * 7)]))} strokeWidth={2.25} className={clsx("fill-none", BLUE)} />
                {[...open, ...closed].map(({ low, high }) => <polyline key={low} points={scale.points(line(bowl(wave, low, high), low, high))} strokeWidth={1.5} className={clsx("fill-none", ORANGE)} />)}
                <polyline points={scale.points([[-3.5, best.value], [3.5, best.value]])} strokeWidth={1.25} className={clsx("fill-none", DASHED_INK)} />
              </Inside>
              <Dot scale={scale} at={[best.x, best.value]} label="best" />
              <Key scale={scale} at={[-3.3, -3.9]} lines={[{ name: "the curve", className: BLUE }, { name: "bowls", className: ORANGE }, { name: "best value so far", className: DASHED_INK }]} />
            </>
          )}
        </Plot>
        <div className="space-y-3">
          <Choice label="Curve" value={shape} options={{ two: SHAPES.two.name, many: SHAPES.many.name }} onChange={(value) => set({ shape: value, tilt, step: 0 })} />
          <Slider label="Tilt" value={tilt} shown={tilt.toFixed(2)} min={-0.5} max={0.5} step={0.05} onChange={(value) => set({ shape, tilt: Number(value.toFixed(2)), step: 0 })} />
          <div className="flex flex-wrap gap-2">
            <button type="button" className={button} onClick={() => set({ shape, tilt, step: at + 1 })} disabled={done}>Split</button>
            <button type="button" className={button} onClick={() => set({ shape, tilt, step: Math.max(0, at - 1) })} disabled={at === 0}>Back</button>
            <button type="button" className={button} onClick={() => set({ shape, tilt, step: steps.length - 1 })} disabled={done}>To the end</button>
          </div>
          <Facts items={[
            { label: "Boxes split", value: String(at) },
            { label: "Boxes open", value: String(open.length) },
            { label: "Best value so far", value: fixed(best.value, 3) },
            { label: "Nothing is below", value: fixed(floor, 3) },
          ]} />
        </div>
      </Columns>
      <Remark>
        {done
          ? `After ${at} splits, every box is closed. No point has a value more than 0.005 below ${fixed(best.value, 3)}. A walk downhill from x = 0.5 ends at ${fixed(downhill, 2)} with ${fixed(wave.f(downhill), 3)}${wave.f(downhill) > best.value + 0.01 ? " and never learns that it is not the best" : ""}.`
          : "The blue box has the lowest floor. If something better exists, it is most likely to hide there, so it is split next."}
      </Remark>
    </Widget>
  );
}

"use client";

import React, { useState } from "react";
import clsx from "clsx";
import { Choice, Presets, Slider } from "@/components/kit/Controls";
import { BLUE, Curve, DASHED_INK, Dot, Inside, ORANGE, Plot, type Position } from "@/components/kit/Plot";
import { Columns, Facts, Remark, Widget } from "@/components/kit/Widget";

interface Shape { bowl: number; wave: number; corner: number }

const PRESETS: (Shape & { label: string })[] = [
  { label: "A bowl", bowl: 0.5, wave: 0, corner: 0 },
  { label: "A bowl with waves", bowl: 0.4, wave: 0.8, corner: 0 },
  { label: "A corner", bowl: 0, wave: 0, corner: 1 },
  { label: "All three, still convex", bowl: 0.8, wave: 0.6, corner: 0.6 },
  { label: "A hill", bowl: -0.5, wave: 0, corner: 0 },
];
const START: Shape = PRESETS[1];
const FROM = -4;
const TO = 4;
const CORNER = 1;
const W = 1.5;

const value = ({ bowl, wave, corner }: Shape, x: number) => (bowl * x * x) / 2 + wave * Math.cos(W * x) + corner * Math.abs(x - CORNER);
const bend = ({ bowl, wave }: Shape, x: number) => bowl - wave * W * W * Math.cos(W * x);
/** The slope to the left and to the right of x. They differ only at the corner. */
const slopes = ({ bowl, wave, corner }: Shape, x: number): Position => {
  const smooth = bowl * x - wave * W * Math.sin(W * x);
  const side = Math.abs(x - CORNER) < 1e-9 ? [-1, 1] : [Math.sign(x - CORNER), Math.sign(x - CORNER)];
  return [smooth + corner * side[0], smooth + corner * side[1]];
};
const PLACES = Array.from({ length: 321 }, (_, i) => FROM + i / 40);
const show = (n: number) => String(Number(n.toFixed(2)) + 0).replace("-", "−");

/** Pieces of the axis where something fails, as pairs of ends */
function pieces(fails: (x: number) => boolean): Position[] {
  const found: Position[] = [];
  let open: number | null = null;
  for (const x of PLACES) {
    if (fails(x)) open ??= x;
    else if (open !== null) { found.push([open, x]); open = null; }
  }
  if (open !== null) found.push([open, TO]);
  return found;
}

/** One function and the three tests for convexity. The orange marks show where a test fails. */
export function ConvexTestsViz() {
  const [shape, setShape] = useState<Shape>(START);
  const [test, setTest] = useState<"chord" | "tangent" | "bend">("chord");
  const [[a, b], setEnds] = useState<Position>([-2, 2]);
  const [at, setAt] = useState(-2);
  const f = (x: number) => value(shape, x);

  const [left, right] = [Math.min(a, b), Math.max(a, b)];
  const chord = (x: number) => (right === left ? f(left) : f(left) + ((x - left) / (right - left)) * (f(right) - f(left)));
  const [low, high] = slopes(shape, at);
  const slope = (low + high) / 2;
  const tangent = (x: number) => f(at) + slope * (x - at);
  const fails = {
    chord: (x: number) => x > left && x < right && f(x) > chord(x) + 1e-6,
    tangent: (x: number) => f(x) < tangent(x) - 1e-6,
    bend: (x: number) => bend(shape, x) < -1e-9,
  }[test];
  const failing = pieces(fails);
  const convex = shape.corner >= 0 && Math.min(...PLACES.map((x) => bend(shape, x))) >= -1e-9;

  return (
    <Widget
      title="Three tests, one property"
      about="Build a function from a bowl, waves and a corner. Orange marks show where the chosen test fails."
      result={convex ? "convex" : "not convex"}
      onReset={() => { setShape(START); setTest("chord"); setEnds([-2, 2]); setAt(-2); }}
      tries={[
        "With the waves, move the ends of the chord. For some chords the test passes. One chord that fails is enough to decide.",
        "Choose the tangent. If it cuts through the curve anywhere, the function is not convex.",
        "Make the waves smaller, slowly, until the function is convex. From then on, no choice of points makes any test fail.",
        "Take the corner and put the tangent at x = 1. There is no single tangent, but many lines fit below.",
      ]}
    >
      <Presets items={PRESETS} onPick={({ bowl, wave, corner }) => setShape({ bowl, wave, corner })} />
      <Choice label="Test" value={test} options={{ chord: "Chord above the curve", tangent: "Tangent below the curve", bend: "Bends upward everywhere" }} onChange={setTest} />
      <Columns>
        <Plot x={[FROM, TO]} y={[-6, 8]} names={["x", "f(x)"]} label={`A function that is ${convex ? "" : "not "}convex. The chosen test ${failing.length ? "fails in places" : "passes here"}.`} height={340}>
          {(scale) => (
            <Inside scale={scale}>
              <Curve scale={scale} of={f} />
              {failing.map(([from, to]) => {
                const inside = PLACES.filter((x) => x >= from && x <= to);
                return <polyline key={from} points={scale.points(inside.map((x): Position => [x, f(x)]))} strokeWidth={5} className={clsx("fill-none", ORANGE)} />;
              })}
              {test === "chord" && <polyline points={scale.points([[left, f(left)], [right, f(right)]])} strokeWidth={2} className={clsx("fill-none", DASHED_INK)} />}
              {test === "chord" && [left, right].map((x, i) => <Dot key={i} scale={scale} at={[x, f(x)]} open />)}
              {test === "tangent" && high - low > 1e-9 && [low, high].map((s) => <polyline key={s} points={scale.points([[FROM, f(at) + s * (FROM - at)], [TO, f(at) + s * (TO - at)]])} strokeWidth={1} className={clsx("fill-none", BLUE)} />)}
              {test === "tangent" && <polyline points={scale.points([[FROM, tangent(FROM)], [TO, tangent(TO)]])} strokeWidth={2} className={clsx("fill-none", DASHED_INK)} />}
              {test !== "chord" && <Dot scale={scale} at={[at, f(at)]} open />}
            </Inside>
          )}
        </Plot>
        <div className="space-y-2">
          <Slider label="Bowl" value={shape.bowl} shown={show(shape.bowl)} min={-1} max={1} step={0.1} onChange={(bowl) => setShape({ ...shape, bowl })} />
          <Slider label="Waves" value={shape.wave} shown={show(shape.wave)} min={0} max={1} step={0.05} onChange={(wave) => setShape({ ...shape, wave })} />
          <Slider label="Corner at 1" value={shape.corner} shown={show(shape.corner)} min={0} max={1.5} step={0.1} onChange={(corner) => setShape({ ...shape, corner })} />
          {test === "chord" ? (
            <>
              <Slider label="One end" value={a} shown={show(a)} min={FROM} max={TO} step={0.25} onChange={(n) => setEnds([n, b])} />
              <Slider label="Other end" value={b} shown={show(b)} min={FROM} max={TO} step={0.25} onChange={(n) => setEnds([a, n])} />
            </>
          ) : (
            <Slider label="Point" value={at} shown={show(at)} min={FROM} max={TO} step={0.25} onChange={setAt} />
          )}
        </div>
      </Columns>
      <Facts
        items={[
          { label: "This test, here", value: failing.length ? "fails" : "passes" },
          test === "chord"
            ? { label: "Halfway: chord and curve", value: `${show(chord((left + right) / 2))} and ${show(f((left + right) / 2))}` }
            : { label: "Slope at the point", value: high - low > 1e-9 ? `${show(low)} to ${show(high)}` : show(slope) },
          { label: "Weakest bend anywhere", value: show(Math.min(...PLACES.map((x) => bend(shape, x)))), note: shape.corner > 0 ? "without the corner" : undefined },
        ]}
      />
      <Remark>
        {failing.length
          ? { chord: "Between the two ends, the curve rises above the chord.", tangent: "Somewhere, the curve dips below the tangent.", bend: "In the marked places the curve bends downward." }[test] + " So the function is not convex."
          : convex
            ? "This function passes all three tests, wherever you put the points."
            : test === "bend" ? "No bend downward." : "Here the test passes. Other points would show that the function is not convex."}
      </Remark>
    </Widget>
  );
}

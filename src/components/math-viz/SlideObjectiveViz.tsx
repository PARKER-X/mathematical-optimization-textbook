"use client";

import React, { useState } from "react";
import clsx from "clsx";
import { button, Slider } from "@/components/kit/Controls";
import { LpPicture, type Scale, viewOf } from "@/components/kit/LpPicture";
import { DASHED_INK, Dot, ORANGE } from "@/components/kit/Plot";
import { type Preset, ProblemEditor, useProblem } from "@/components/kit/ProblemEditor";
import { Columns, Facts, Remark, Widget } from "@/components/kit/Widget";
import { dot, Fraction } from "@/lib/or/fraction";
import { show, showConstraint, showPoint, showSum } from "@/lib/or/notation";
import { regionInside } from "@/lib/or/plane";
import { type LinearProgram, simplex } from "@/lib/or/simplex";

const APEX = "max 40x1 + 50x2; 2x1 + x2 <= 100; x1 + 2x2 <= 80";
const PRESETS: Preset[] = [
  { label: "Apex workshop", text: APEX },
  { label: "A whole edge is best", text: "max 40x1 + 20x2; 2x1 + x2 <= 100; x1 + 2x2 <= 80" },
  { label: "Open region, lowest cost", text: "min 6x1 + 4x2; x1 + x2 >= 5; 2x1 + x2 >= 7" },
  { label: "The feed mill", text: "min 0.26x1 - 0.08x2; 0.40x1 + 0.08x2 >= 10; 0.05x1 + 0.08x2 <= 3; x1 + x2 <= 100" },
  { label: "No limit", text: "max 2x1 + 3x2; x2 - x1 <= 2; x1 - 2x2 <= 2" },
  { label: "No plan", text: "max 3x1 + 2x2; x1 + x2 <= 4; 2x1 + 2x2 >= 12" },
];

/** A round step with about 100 of them in the range. */
const roundStep = (range: number) => {
  const power = 10 ** Math.floor(Math.log10(range / 100));
  return [1, 2, 5, 10].map((one) => one * power).find((one) => range / one <= 130)!;
};

/** The line of all plans with the same value, moved by the reader until it leaves the region. */
export function SlideObjectiveViz() {
  const { text, problem, error, start, edit } = useProblem(APEX, { variables: [2, 2], constraints: 6 });
  const [chosen, setChosen] = useState<Fraction | null>(null);
  if (!problem) throw new Error(`SlideObjectiveViz cannot read its problem: ${start}`);

  const { objective, names, goal } = problem;
  const max = goal === "max";
  const best = simplex(problem);
  const view = viewOf(problem).map((end) => (best.status === "unbounded" ? 2 * end : end)) as [number, number];
  const box = view.map((end) => Fraction.of(String(end)));
  const frame = regionInside({ ...problem, constraints: [] }, box[0], box[1]);
  const inView = regionInside(problem, box[0], box[1]);
  const values = (inView.length > 0 ? inView : frame).map((point) => dot(objective, point).toNumber());
  const [least, most] = [Math.min(...values), Math.max(...values)];
  const step = roundStep(most - least || 1);
  const from = Math.floor((max ? least : Math.max(least < 0 ? -Infinity : 0, least - 0.25 * (most - least))) / step) * step;
  const to = Math.ceil((max ? most + (best.status === "unbounded" ? -0.15 : 0.12) * (most - least) : least + 0.9 * (most - least)) / step) * step;
  const first = Fraction.of(String(Number((Math.round((max ? from + 0.4 * (to - from) : from + 0.75 * (to - from)) / step) * step).toPrecision(6))));
  const z = chosen ?? first;
  const row = { coefficients: objective, relation: "=" as const, rhs: z };
  const all = { ...problem, constraints: [...problem.constraints, row] };
  const inPicture = regionInside(all, box[0], box[1]);
  // The picture is a window. The plans are looked for far beyond it.
  const far = box.map((end) => end.times(Fraction.of(1000)));
  const worthZ = regionInside(all, far[0], far[1]);
  const showEnd = (point: Fraction[]) => (point.some((v, j) => v.equals(far[j])) ? "without end" : showPoint(point));
  const change = (to: string) => { edit(to); setChosen(null); };
  const past = best.status === "optimal" && (max ? z.compare(best.value!) > 0 : z.compare(best.value!) < 0);

  return (
    <Widget
      title="Slide the line of equal value"
      about={`All plans on the dashed line are worth the same. Drag it in the picture or use the slider, and make the value as ${max ? "large" : "small"} as you can.`}
      result={worthZ.length === 0 ? `No plan is worth ${show(z)}` : worthZ.length === 1 ? `One plan is worth ${show(z)}` : `Many plans are worth ${show(z)}`}
      onReset={() => change(start)}
      tries={[
        "Move the line of the workshop outward. The orange piece shrinks until one single corner is left, and then nothing.",
        "Choose “A whole edge is best”. The last piece is an edge and not a corner.",
        "Choose “Open region, lowest cost”. The region has no end, and the lowest cost exists all the same.",
        "Choose “No limit”. The line never leaves the region, however far you move it.",
      ]}
    >
      <Columns>
        <LpPicture problem={problem} view={view} label={`The region and the line of all plans worth ${show(z)}. ${worthZ.length === 0 ? "They do not meet." : `They share the piece from ${worthZ.map(showEnd).join(" to ")}.`}`} lines={problem.constraints.map((one) => showConstraint(one, names))}>
          {(scale) => (
            <Drag scale={scale} onMove={(x, y) => {
              const value = objective[0].toNumber() * x + objective[1].toNumber() * y;
              setChosen(Fraction.of(String(Number((Math.round(Math.min(to, Math.max(from, value)) / step) * step).toPrecision(6)))));
            }}>
              <polyline points={scale.path(scale.line(objective, z))} strokeWidth={1.75} className={clsx("fill-none", DASHED_INK)} />
              {inPicture.length === 2 && <polyline points={scale.path(inPicture)} strokeWidth={5} strokeLinecap="round" className={clsx("fill-none", ORANGE)} />}
              {worthZ.length === 1 && <Dot scale={scale} at={worthZ[0].map((v) => v.toNumber()) as [number, number]} label={showPoint(worthZ[0])} />}
            </Drag>
          )}
        </LpPicture>
        <div className="space-y-3">
          <p className="font-mono text-[13px] text-ink">{showSum(objective, names)} = {show(z)}</p>
          <Slider label="Value of the line" value={z.toNumber()} shown={show(z)} min={from} max={to} step={step} onChange={(v) => setChosen(Fraction.of(String(Number(v.toPrecision(6)))))} />
          {best.status === "optimal" && <button type="button" className={button} onClick={() => setChosen(best.value!)}>Move to the last point</button>}
          <Facts items={[{ label: "Plans worth this much", value: worthZ.length === 0 ? "none" : worthZ.length === 1 ? showPoint(worthZ[0]) : `${showEnd(worthZ[0])} to ${showEnd(worthZ[1])}` }]} />
        </div>
      </Columns>
      <Remark>{explain(problem, best, past, z)}</Remark>
      <ProblemEditor text={text} error={error} presets={PRESETS} onEdit={change} />
    </Widget>
  );
}

function explain({ goal }: LinearProgram, best: ReturnType<typeof simplex>, past: boolean, z: Fraction) {
  if (best.status === "infeasible") return "The limits contradict each other, so there is no region and no plan, whatever the line does.";
  if (best.status === "unbounded") return `From ${showPoint(best.x!)} you can go in the direction ${showPoint(best.direction!)} for ever, and the value improves all the way. So there is no last point.`;
  if (past) return `The line has left the region. No plan is worth ${show(z)}.`;
  if (z.equals(best.value!)) return "This is the last position in which the line still touches the region. No plan is better.";
  return `The line still crosses the region, so there are plans that are ${goal === "max" ? "worth more" : "cheaper"}. Move on.`;
}

/** Lets the reader pull the line with a mouse or a finger. The slider does the same for the keyboard. */
function Drag({ scale, onMove, children }: { scale: Scale; onMove: (x: number, y: number) => void; children: React.ReactNode }) {
  const move = (event: React.PointerEvent<SVGGElement>) => {
    const svg = event.currentTarget.ownerSVGElement!;
    const at = new DOMPoint(event.clientX, event.clientY).matrixTransform(svg.getScreenCTM()!.inverse());
    const value = (px: number, axis: (v: number) => number) => (px - axis(0)) / (axis(1) - axis(0));
    onMove(value(at.x, scale.x), value(at.y, scale.y));
  };
  const [left, right, top, bottom] = [scale.x(0), scale.x(scale.width), scale.y(scale.height), scale.y(0)];
  return (
    <g
      className="cursor-grab active:cursor-grabbing"
      style={{ touchAction: "pan-y" }}
      onPointerDown={(event) => { event.currentTarget.setPointerCapture(event.pointerId); move(event); }}
      onPointerMove={(event) => event.buttons === 1 && move(event)}
    >
      <rect x={left} y={top} width={right - left} height={bottom - top} className="fill-transparent" />
      {children}
    </g>
  );
}

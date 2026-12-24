"use client";

import React, { useState } from "react";
import { Presets, Slider } from "@/components/kit/Controls";
import { Arrow, BLUE, DASHED_INK, Inside, Note, ORANGE, Plot, type Position } from "@/components/kit/Plot";
import { Columns, Facts, Remark, Widget } from "@/components/kit/Widget";

interface Setting { a: number; b: number; d: number }

const FIRST: Setting = { a: 2, b: 1, d: 2 };
const PRESETS: (Setting & { label: string })[] = [
  { label: "A bowl", ...FIRST },
  { label: "A saddle", a: 1, b: 2, d: 1 },
  { label: "A valley with a flat floor", a: 1, b: 1, d: 1 },
  { label: "A hill", a: -2, b: 1, d: -1 },
];
const show = (value: number) => String(Number(value.toFixed(2)) + 0).replace("-", "−");
const degrees = (vector: Position) => ((Math.atan2(vector[1], vector[0]) * 180) / Math.PI + 360) % 180;

/** A symmetric matrix applied to a direction that the reader turns. */
export function MatrixDirectionViz() {
  const [{ a, b, d }, set] = useState<Setting>(FIRST);
  const [angle, setAngle] = useState(0);
  const x: Position = [Math.cos((angle * Math.PI) / 180), Math.sin((angle * Math.PI) / 180)];
  const image: Position = [a * x[0] + b * x[1], b * x[0] + d * x[1]];
  const form = x[0] * image[0] + x[1] * image[1];

  const [middle, radius] = [(a + d) / 2, Math.hypot((a - d) / 2, b)];
  const values = [middle + radius, middle - radius];
  // The direction of the larger one, and the other is at a right angle to it. Any direction does if both are the same.
  const first = radius ? degrees([Math.cos(Math.atan2(2 * b, a - d) / 2), Math.sin(Math.atan2(2 * b, a - d) / 2)]) : 0;
  const axes = [first, (first + 90) % 180];
  const isAxis = radius === 0 || Math.abs(x[0] * image[1] - x[1] * image[0]) < 0.03;
  const kind = values[1] > 1e-9 ? "positive definite" : values[1] > -1e-9 && values[0] > 1e-9 ? "positive semidefinite" : values[0] < -1e-9 ? "negative definite" : values[0] < 1e-9 ? (values[1] < -1e-9 ? "negative semidefinite" : "zero") : "indefinite";

  return (
    <Widget
      title="Turn a direction and watch the matrix"
      about="The blue arrow x has length 1. The orange arrow is Hx. Find the directions in which both lie on one line."
      result={`xᵀHx = ${show(form)}`}
      onReset={() => { set(FIRST); setAngle(0); }}
      tries={[
        "Turn x slowly. In two directions the orange arrow does not turn away from the blue one. These are the eigenvectors, and the dashed lines show them.",
        "Bowl: xᵀHx stays positive all the way round, because both eigenvalues are positive.",
        "Saddle: find a direction in which xᵀHx is negative. There the orange arrow points to the other side.",
        "Valley: at 135 degrees the matrix turns x into nothing.",
      ]}
    >
      <Presets items={PRESETS} onPick={({ a, b, d }) => set({ a, b, d })} />
      <Columns>
        <Plot x={[-4, 4]} y={[-4, 4]} names={["first", "second"]} label={`The direction at ${angle} degrees and what the matrix makes of it.`} height={430}>
          {(scale) => (
            <>
              <Inside scale={scale}>
                {radius > 0 && axes.map((axis) => {
                  const [c, s] = [Math.cos((axis * Math.PI) / 180) * 6, Math.sin((axis * Math.PI) / 180) * 6];
                  return <polyline key={axis} points={scale.points([[-c, -s], [c, s]])} strokeWidth={1} className={`fill-none ${DASHED_INK}`} />;
                })}
                <circle cx={scale.x(0)} cy={scale.y(0)} r={scale.x(1) - scale.x(0)} strokeWidth={1} className="fill-none stroke-muted" />
                <Arrow scale={scale} from={[0, 0]} to={image} className={ORANGE} />
                <Arrow scale={scale} from={[0, 0]} to={x} className={BLUE} />
              </Inside>
              <Note scale={scale} at={[x[0] * 1.35, x[1] * 1.35]} anchor="middle">x</Note>
              {image.every((n) => Math.abs(n) < 3.6) && Math.hypot(...image) > 1.6 && <Note scale={scale} at={[image[0] * 1.12, image[1] * 1.12]} anchor="middle">Hx</Note>}
            </>
          )}
        </Plot>
        <div className="space-y-2">
          <Slider label="Direction of x" value={angle} shown={`${angle}°`} min={0} max={359} onChange={setAngle} />
          <Slider label="First on the diagonal" value={a} shown={show(a)} min={-3} max={3} step={0.5} onChange={(a) => set({ a, b, d })} />
          <Slider label="Second on the diagonal" value={d} shown={show(d)} min={-3} max={3} step={0.5} onChange={(d) => set({ a, b, d })} />
          <Slider label="Beside the diagonal, twice" value={b} shown={show(b)} min={-3} max={3} step={0.5} onChange={(b) => set({ a, b, d })} />
        </div>
      </Columns>
      <Facts
        items={[
          { label: "H", value: <>{`[ ${show(a)}  ${show(b)} ]`}<br />{`[ ${show(b)}  ${show(d)} ]`}</> },
          { label: "Hx", value: `(${show(image[0])}, ${show(image[1])})` },
          { label: "Eigenvalues", value: `${show(values[0])} and ${show(values[1])}` },
          { label: "The matrix is", value: kind },
        ]}
      />
      <Remark>
        {isAxis
          ? `Here Hx is ${show(form)} times x. The matrix only makes the arrow longer, shorter or turns it around, so this is an eigenvector.`
          : `Hx points in another direction than x, so this is no eigenvector. The part of Hx that runs along x is ${show(form)} long, and this is xᵀHx.`}
      </Remark>
    </Widget>
  );
}

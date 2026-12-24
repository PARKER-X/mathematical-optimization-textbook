"use client";

import React, { useState } from "react";
import clsx from "clsx";
import { Choice, Slider } from "@/components/kit/Controls";
import { Curve, DASHED_INK, Dot, Inside, ORANGE, Plot, type Position } from "@/components/kit/Plot";
import { Columns, Remark, Widget } from "@/components/kit/Widget";

interface Shape {
  /** What the two numbers are called, their ranges and their first values */
  a: [name: string, min: number, max: number, start: number];
  b: [name: string, min: number, max: number, start: number, step?: number];
  of: (x: number, a: number, b: number) => number;
  formula: (a: number, b: number) => string;
  rows: number[];
  top: number;
  test: "change" | "ratio" | null;
  says: (a: number, b: number) => string;
}

const EVEN = [0, 1, 2, 3, 4, 5, 6];
const SHAPES: Record<"line" | "square" | "growth" | "doubling" | "pieces", Shape> = {
  line: {
    a: ["Value at 0", 0, 60, 20], b: ["Change per step", -8, 8, 5],
    of: (x, a, b) => a + b * x, formula: (a, b) => `${a} ${b < 0 ? "−" : "+"} ${Math.abs(b)}x`, rows: EVEN, top: 120, test: "change",
    says: (_, b) => `Every step changes the value by ${text(b)}. It does not matter where the step begins. That is what makes a line straight.`,
  },
  square: {
    a: ["Factor of x", 0, 60, 40], b: ["Factor of x²", -5, 5, -4],
    of: (x, a, b) => a * x + b * x * x, formula: (a, b) => `${a}x ${b < 0 ? "−" : "+"} ${Math.abs(b)}x²`, rows: EVEN, top: 120, test: "change",
    says: (_, b) => `The changes are different, but each differs from the one before by ${text(2 * b)}, which is twice the factor of x².`,
  },
  growth: {
    a: ["Value at 0", 5, 60, 20], b: ["Factor per step", 0.5, 1.5, 1.2, 0.05],
    of: (x, a, b) => a * b ** x, formula: (a, b) => `${a} · ${b}ˣ`, rows: EVEN, top: 120, test: "ratio",
    says: (_, b) => `Every step multiplies the value by ${b}. The more there is, the more is ${b < 1 ? "lost" : "added"}.`,
  },
  doubling: {
    a: ["Added by each doubling", 5, 40, 30], b: ["Value at 1", 0, 40, 0],
    of: (x, a, b) => b + a * Math.log2(x), formula: (a, b) => `${b ? `${b} + ` : ""}${a} · log₂ x`, rows: [1, 2, 4, 8], top: 120, test: null,
    says: (a) => `Look at the rows: x doubles from each to the next, and the value grows by ${a}. The next ${a} always cost as much as everything before.`,
  },
  pieces: {
    a: ["Price up to the corner", 0, 20, 8], b: ["Price beyond it", 0, 30, 20],
    of: (x, a, b) => a * Math.min(x, 5) + b * Math.max(x - 5, 0), formula: (a, b) => `${a}x up to 5, then ${b} for each further x`, rows: [2, 3, 4, 5, 6, 7, 8], top: 120, test: "change",
    says: (a, b) => (a === b ? "Both prices are the same, so the corner disappears." : `The change is ${a} up to the corner at 5, and ${b} after it. The curve bends ${b > a ? "up" : "down"}.`),
  },
};
const NAMES = { line: "Straight line", square: "With a square", growth: "Growth by a factor", doubling: "Logarithm", pieces: "Straight pieces" };

const text = (value: number) => String(Number(value.toFixed(1))).replace("-", "−");

/** The same function as a formula, a table and a graph. The table shows by which pattern a shape can be recognized. */
export function FunctionShapesViz() {
  const [kind, setKind] = useState<keyof typeof SHAPES>("line");
  const shape = SHAPES[kind];
  const [a, setA] = useState(shape.a[3]);
  const [b, setB] = useState(shape.b[3]);
  const [row, setRow] = useState(2);
  const pick = (next: keyof typeof SHAPES) => {
    setKind(next);
    setA(SHAPES[next].a[3]);
    setB(SHAPES[next].b[3]);
    setRow(2);
  };

  const values = shape.rows.map((x) => shape.of(x, a, b));
  const at: Position = [shape.rows[row], values[row]];
  const before: Position = [shape.rows[row - 1], values[row - 1]];
  const change = at[1] - before[1];
  const third = (i: number) => {
    if (shape.test === "ratio") return i > 0 ? text2(values[i] / values[i - 1]) : "";
    return shape.test && i > 1 ? text(values[i] - 2 * values[i - 1] + values[i - 2]) : "";
  };

  return (
    <Widget
      title="One function, seen three ways"
      about="Choose a shape and its two numbers. Then look for the pattern in the table."
      result={`f(x) = ${shape.formula(a, b)}`}
      onReset={() => pick("line")}
      tries={[
        "Straight line: change its two numbers. Which one moves the line, and which one turns it?",
        "With a square: the last column is the same in every row. Make the factor of x² positive, and then zero.",
        "Growth by a factor: set the factor below 1. The value gets smaller and smaller but never reaches 0.",
        "Straight pieces: a second price that is higher bends the line up, a lower one bends it down. The difference decides how hard a model will be.",
      ]}
    >
      <Choice label="Shape" value={kind} options={NAMES} onChange={pick} />
      <Columns>
        <Plot x={[0, 8]} y={[-40, shape.top]} names={["x", "f(x)"]} label={`The graph of ${shape.formula(a, b)}.`} height={300}>
          {(scale) => (
            <>
              <Curve scale={scale} of={(x) => (kind === "doubling" ? shape.of(Math.max(x, 1e-3), a, b) : shape.of(x, a, b))} />
              <Inside scale={scale}>
                <polyline points={scale.points([before, [at[0], before[1]]])} strokeWidth={1.5} className={clsx("fill-none", DASHED_INK)} />
                <polyline points={scale.points([[at[0], before[1]], at])} strokeWidth={2.5} className={clsx("fill-none", ORANGE)} />
              </Inside>
              {at[1] >= -40 && at[1] <= shape.top && <Dot scale={scale} at={at} label={`${change < 0 ? "−" : "+"}${text(Math.abs(change))}`} />}
            </>
          )}
        </Plot>
        <div className="space-y-3">
          <Slider label={shape.a[0]} value={a} min={shape.a[1]} max={shape.a[2]} onChange={setA} />
          <Slider label={shape.b[0]} value={b} shown={String(b).replace("-", "−")} min={shape.b[1]} max={shape.b[2]} step={shape.b[4] ?? 1} onChange={setB} />
          <Slider label="Step shown in the picture" value={row} shown={`x from ${before[0]} to ${at[0]}`} min={1} max={shape.rows.length - 1} onChange={setRow} />
        </div>
      </Columns>
      <div className="overflow-x-auto">
        <table className="w-full table-fixed text-right font-mono text-xs text-ink">
          <thead>
            <tr className="border-b border-hairline font-sans text-[11px] text-muted">
              <th className="py-1 font-normal">x</th>
              <th className="font-normal">f(x)</th>
              <th className="font-normal">change</th>
              {shape.test && <th className="font-normal">{shape.test === "ratio" ? "factor" : "change of the change"}</th>}
            </tr>
          </thead>
          <tbody>
            {shape.rows.map((x, i) => (
              <tr key={x} className={clsx("border-b border-hairline", i === row && "bg-[var(--bg-subtle)] font-bold")}>
                <td className="py-1">{x}</td>
                <td>{text(values[i])}</td>
                <td>{i > 0 && text(values[i] - values[i - 1])}</td>
                {shape.test && <td>{third(i)}</td>}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <Remark>{shape.says(a, b)}</Remark>
    </Widget>
  );
}

const text2 = (value: number) => String(Number(value.toFixed(2)));

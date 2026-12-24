"use client";

import React, { useState } from "react";
import clsx from "clsx";
import { BLUE, DASHED_INK, Inside, ORANGE, Plot, type Position } from "@/components/kit/Plot";
import { ProblemEditor } from "@/components/kit/ProblemEditor";
import { Columns, Remark, Widget } from "@/components/kit/Widget";
import { type Bend, looksLike, type Node, readFormula } from "@/lib/or/curvature";

const START = "sqrt(1 + square(x))";
const PRESETS = [START, "norm(1, x)", "square(square(x) - 1)", "square(square(x) + 1)", "inv(sqrt(p))", "p * inv(x)", "log(x) - square(x)", "max(2 * x, 1 - x)"].map((text) => ({ label: text, text }));
const SIGN = { plus: ". The value is never negative", minus: ". The value is never positive", unknown: "" };
const VERDICT: Record<Bend, string> = { constant: "accepted: constant", straight: "accepted: straight", convex: "accepted: convex", concave: "accepted: concave", unknown: "refused" };

/** The parts of a formula, the innermost first, each with how deep it lies */
function parts(node: Node, depth = 0): { node: Node; depth: number }[] {
  return [...node.inside.filter((one) => one.bend !== "constant").flatMap((one) => parts(one, depth + 1)), { node, depth }];
}

function read(text: string): { formula: Node | null; error: string | null } {
  try {
    return { formula: readFormula(text), error: null };
  } catch (error) {
    return { formula: null, error: (error as Error).message };
  }
}

/** The reader types a formula. Rules decide, part by part, whether it is surely convex, and a picture shows what it does. */
export function CurvatureViz() {
  const [{ text, formula, error }, set] = useState(() => ({ text: START, formula: readFormula(START), error: null as string | null }));
  const edit = (next: string) => set((old) => {
    const now = read(next);
    return { text: next, formula: now.formula ?? old.formula, error: now.error };
  });
  const f = (x: number) => formula.value({ x, p: x });
  // Formulas with p, sqrt, log or inv need a positive input
  const from = /\b(p|log|sqrt|inv)\b/.test(formula.text) && !Number.isFinite(f(-3)) ? 0.05 : -3;
  const curve = Array.from({ length: 121 }, (_, i): Position => {
    const x = from + (i / 120) * (3 - from);
    return [x, f(x)];
  }).filter(([, y]) => Number.isFinite(y));
  const samples = curve.map(([, y]) => y);
  const [low, high] = [Math.min(...samples, 0), Math.min(Math.max(...samples, 1), 12)];
  const bottom = Math.max(low, -12);
  const looks = looksLike(f, from, 3);
  const steps = parts(formula);
  const seen = new Set<string>();
  const list = steps.filter(({ node }) => !seen.has(node.text) && seen.add(node.text));
  const ends: Position[] = [from + 0.3, 2.7].map((x) => [x, f(x)]);

  return (
    <Widget
      title="Will the rules accept it?"
      about="Type a formula of x, and of p, which is never negative. The rules look at one part after the other, from the inside to the outside."
      result={VERDICT[formula.bend]}
      onReset={() => edit(START)}
      tries={[
        "The first formula is refused, although the curve bends up everywhere. Choose norm(1, x). It is the same function, and it is accepted.",
        "Compare square(square(x) − 1) with square(square(x) + 1). A sign inside changes everything.",
        "Write a formula that is convex for the rules and has log in it. A minus helps.",
      ]}
    >
      <Columns>
        <div className="space-y-3">
          <ProblemEditor title="Your formula" text={text} error={error} help="Use x, p, numbers, + − * / and square, abs, exp, inv, norm, sqrt, log, max, min." presets={PRESETS} onEdit={edit} />
        </div>
        <Plot x={[Math.min(0, from), 3]} y={[bottom - 0.04 * (high - bottom), high + 0.08 * (high - bottom)]} names={["x", "value"]} height={250} label={`The curve of ${formula.text}. Between ${from} and 3 it looks ${looks === "both" ? "partly convex and partly concave" : looks}.`}>
          {(scale) => (
            <Inside scale={scale}>
              <polyline points={scale.points(curve)} strokeWidth={2} className={clsx("fill-none", BLUE)} />
              {ends.every(([, y]) => Number.isFinite(y)) && <polyline points={scale.points(ends)} strokeWidth={1.5} className={clsx("fill-none", formula.bend === "unknown" ? ORANGE : DASHED_INK)} />}
            </Inside>
          )}
        </Plot>
      </Columns>
      <ol className="mt-4 space-y-1 text-xs text-ink">
        {list.map(({ node, depth }, i) => (
          <li key={node.text} className="grid gap-x-3 border-t border-hairline py-1.5 sm:grid-cols-[minmax(0,1fr)_7rem_minmax(0,1.6fr)]" style={{ paddingLeft: `${Math.min(depth, 4) * 0.6}rem` }}>
            <code className="break-words font-mono">{node.text}</code>
            <span className={clsx("font-semibold", node.bend === "unknown" && "text-[#c2410c] dark:text-[#fb923c]")}>{node.bend === "unknown" ? "✗ unknown" : `✓ ${node.bend}`}</span>
            <span className="text-muted">{node.why}{node.bend !== "unknown" && i > 0 ? SIGN[node.sign] : ""}.</span>
          </li>
        ))}
      </ol>
      <Remark>
        {formula.bend !== "unknown"
          ? `Every step follows a rule, so the formula is ${formula.bend} for all values, not only for the drawn ones.${formula.bend === "convex" ? " You may minimize it, or say that it is at most a number." : formula.bend === "concave" ? " You may maximize it, or say that it is at least a number." : ""}`
          : looks === "both"
            ? "The rules refuse it, and they are right: the curve bends up at one place and down at another."
            : `The rules refuse it. But between ${from} and 3 the curve is ${looks}. Perhaps there is another way to write the same function.`}
      </Remark>
    </Widget>
  );
}

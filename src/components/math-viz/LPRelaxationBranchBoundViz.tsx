"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import clsx from "clsx";
import { LpPicture, PlanDot, Region, type Scale } from "@/components/kit/LpPicture";
import { DASHED_INK, HALO, ORANGE } from "@/components/kit/Plot";
import { type Preset, ProblemEditor, useProblem } from "@/components/kit/ProblemEditor";
import { AtStep, Steps } from "@/components/kit/Steps";
import { Columns, Remark, Widget } from "@/components/kit/Widget";
import { branchAndBound, type TreeNode, type TreeSearch, withBounds } from "@/lib/or/branch-and-bound";
import { explainNode } from "@/lib/or/explain";
import { Fraction } from "@/lib/or/fraction";
import { show, showName, showPoint } from "@/lib/or/notation";
import { regionInside } from "@/lib/or/plane";
import { isFeasible, type LinearProgram } from "@/lib/or/simplex";

const EXAMPLE = "max 5x1 + 4x2; x1 + x2 <= 4.5; 2x1 + x2 <= 7.2";
const NODE_LIMIT = 60;

const PRESETS: Preset[] = [
  { label: "Rounding fails", text: EXAMPLE },
  { label: "Far from the rounded plan", text: "max 8x1 + 5x2; x1 + x2 <= 6; 9x1 + 5x2 <= 45" },
  { label: "Whole at once", text: "max 40x1 + 30x2; 2x1 + x2 <= 10; x1 + 2x2 <= 11" },
  { label: "No whole plan", text: "max x1 + x2; 4x1 - 4x2 = 2; x1 <= 3" },
  { label: "Long search", text: "max x1 + x2; 3x1 + 3x2 <= 20; 7x1 - 2x2 >= 1; 2x1 - 7x2 <= 1" },
];

/** Branch and bound on the reader's own problem with two whole-number variables: region and tree in step. */
export function LPRelaxationBranchBoundViz({ problem: initial = EXAMPLE }: { problem?: string }) {
  const { text, problem, error, start, edit } = useProblem(initial, { variables: [2, 2], constraints: 8 });
  const [step, setStep] = useState(0);
  const search = useMemo(() => problem && branchAndBound(problem, { nodeLimit: NODE_LIMIT }), [problem]);

  if (!problem || !search) throw new Error(`LPRelaxationBranchBoundViz cannot read its problem: ${start}`);
  const last = search.nodes.length - 1;
  const at = Math.min(step, last);

  return (
    <Widget
      title="Finding the best whole-number plan"
      about="The dots are the whole plans. Each step solves the problem without the whole-number rule, then splits the region where that leaves a fraction."
      tries={[
        "Choose “Far from the rounded plan”. The first answer is (3.75, 2.25), but the best whole plan is (5, 0).",
        "Choose “No whole plan”. The region is a line that passes between all the dots, and the search proves that none lies on it.",
        "Type your own problem with two variables.",
      ]}
    >
      <Columns>
        <div className="md:order-last print:order-last">
          <ProblemEditor text={text} error={error} presets={PRESETS} onEdit={(value) => { edit(value); setStep(0); }} />
        </div>
        <AtStep step={at} last={last}>
          {(step) => (
            <LpPicture problem={problem} faint={search.nodes[step].bounds.length > 0} label="The feasible region, the whole plans in it, and the part of the region that this step looks at.">
              {(scale) => <Node scale={scale} problem={problem} node={search.nodes[step]} />}
            </LpPicture>
          )}
        </AtStep>
      </Columns>

      {search.status === "unbounded" ? (
        <Remark>Without the whole-number rule this problem is unbounded: Z can improve for ever. Add a constraint that stops it.</Remark>
      ) : (
        <>
          <Steps
            step={at}
            last={last}
            onStep={setStep}
            explain={(step) => (
              <>
                <p className="font-mono text-xs font-semibold">{progress(problem, search.nodes[step])}</p>
                <p>{explainNode(problem, search, step)}</p>
                {step === last && <p className="font-semibold">{verdict(search)}</p>}
              </>
            )}
          />
          <AtStep step={at} last={last}>{(step) => <Tree search={search} names={problem.names} step={step} />}</AtStep>
        </>
      )}
    </Widget>
  );
}

function progress({ goal }: LinearProgram, { best, bound }: TreeNode) {
  const found = `Best whole plan so far: ${best ? `${showPoint(best.x)}, Z = ${show(best.value)}` : "none"}`;
  return bound ? `${found} · Still possible: Z ${goal === "max" ? "≤" : "≥"} ${show(bound)}` : found;
}

function verdict({ status, x, value, nodes }: TreeSearch) {
  if (status === "optimal") return `No open branch is left, so ${showPoint(x!)} with Z = ${show(value!)} is the best whole plan.`;
  if (status === "infeasible") return "No open branch is left and no whole plan was found, so there is none.";
  return `The search stopped here after ${nodes.length} steps${value ? `, so ${showPoint(x!)} may not be the best plan` : ""}.`;
}

function Node({ scale, problem, node }: { scale: Scale; problem: LinearProgram; node: TreeNode }) {
  const here = withBounds(problem, node.bounds);
  const region = regionInside(here, Fraction.of(scale.width), Fraction.of(scale.height));
  const plan = node.relaxation?.status === "optimal" ? node.relaxation : null;
  const objective = plan ? scale.line(problem.objective, plan.value!) : [];
  return (
    <>
      {node.bounds.length > 0 && <Region scale={scale} points={region} />}
      {objective.length === 2 && <polyline points={scale.path(objective)} strokeWidth={1.5} className={DASHED_INK} />}
      {wholePoints(scale).map(([x, y]) => {
        const point = [Fraction.of(x), Fraction.of(y)];
        if (!isFeasible(problem, point)) return null;
        return <circle key={`${x},${y}`} cx={scale.x(x)} cy={scale.y(y)} r={3.5} strokeWidth={1.25} className={clsx("stroke-ink", isFeasible(here, point) ? "fill-ink" : "fill-surface")} />;
      })}
      {plan && <PlanDot scale={scale} at={plan.x!} label={showPoint(plan.x!)} />}
    </>
  );
}

/** The whole points in view, unless there are too many to tell apart. */
function wholePoints({ width, height }: Scale): [number, number][] {
  if (width * height > 900) return [];
  return Array.from({ length: Math.floor(width) + 1 }, (_, x) =>
    Array.from({ length: Math.floor(height) + 1 }, (_, y): [number, number] => [x, y])
  ).flat();
}

const SPACE = 78;
const LEVEL = 74;

/** The nodes handled so far. Every node keeps its place from the first step to the last. */
function Tree({ search: { nodes }, names, step }: { search: TreeSearch; names: string[]; step: number }) {
  const place = useMemo(() => {
    const x: number[] = [];
    let leaves = 0;
    const visit = (id: number) => {
      const children = nodes
        .filter((node) => node.parent === id)
        .sort((a, b) => Number(a.bounds.at(-1)!.relation === ">=") - Number(b.bounds.at(-1)!.relation === ">="));
      children.forEach((child) => visit(child.id));
      x[id] = children.length ? children.reduce((total, child) => total + x[child.id], 0) / children.length : leaves++;
    };
    visit(0);
    return { x, width: leaves * SPACE, height: (Math.max(...nodes.map((node) => node.depth)) + 1) * LEVEL };
  }, [nodes]);
  const center = (node: TreeNode) => [(place.x[node.id] + 0.5) * SPACE, node.depth * LEVEL + 34];

  // Keep the current node in view when the tree is wider than the page
  const frame = useRef<HTMLDivElement>(null);
  const current = center(nodes[step])[0];
  useEffect(() => {
    const box = frame.current;
    if (box) box.scrollLeft = current - box.clientWidth / 2;
  }, [current]);

  return (
    <div className="space-y-1.5 print:break-inside-avoid">
      <div ref={frame} className="overflow-x-auto" tabIndex={0} role="group" aria-label="Search tree so far">
        <svg viewBox={`0 0 ${place.width} ${place.height}`} width={place.width} height={place.height} className="mx-auto block max-w-none print:h-auto print:max-w-full" aria-hidden>
          {nodes.slice(0, step + 1).map((node) => {
            const [x, y] = center(node);
            const above = node.parent === null ? null : center(nodes[node.parent]);
            const added = node.bounds.at(-1);
            const value = node.relaxation?.value;
            const mark = { branched: "", whole: "✓ ", infeasible: "✕", "no better": "■ " }[node.outcome];
            return (
              <g key={node.id}>
                {above && <line x1={above[0]} y1={above[1] + 13} x2={x} y2={y - 25} className="stroke-muted" />}
                {added && (
                  <text x={x} y={y - 16} textAnchor="middle" className={clsx("fill-ink font-mono text-[10px]", HALO)}>
                    {showName(names[added.variable])} {added.relation === "<=" ? "≤" : "≥"} {show(added.rhs)}
                  </text>
                )}
                <rect
                  x={x - 32} y={y - 13} width={64} height={26} rx={6}
                  strokeWidth={node.id === step ? 2.5 : 1}
                  className={clsx("fill-surface", node.id === step ? ORANGE : "stroke-muted")}
                />
                <text x={x} y={y + 4} textAnchor="middle" className="fill-ink font-mono text-[11px] font-semibold">
                  {mark}
                  {value ? value.toDecimal(2).replace(/\.?0+$/, "").replace("-", "−") : ""}
                </text>
              </g>
            );
          })}
        </svg>
      </div>
      <p className="text-[11px] text-muted">Each box shows Z without the whole-number rule. ✓ whole plan · ✕ nothing feasible · ■ closed, cannot beat the best plan</p>
    </div>
  );
}

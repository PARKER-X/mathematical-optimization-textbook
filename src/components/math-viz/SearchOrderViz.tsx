"use client";

import React, { useMemo, useState } from "react";
import { Choice, Slider } from "@/components/kit/Controls";
import { BLUE, Inside, Key, ORANGE, Plot, type Position } from "@/components/kit/Plot";
import { Columns, Facts, Remark, Widget } from "@/components/kit/Widget";
import { branchAndBound, type TreeNode } from "@/lib/or/branch-and-bound";
import { linearProgram } from "@/lib/or/simplex";

const VALUE = [19, 19, 12, 40, 19, 18, 19];
const MONEY = [4, 12, 6, 14, 8, 5, 8];
const PEOPLE = [11, 6, 3, 14, 9, 6, 7];
const PROBLEM = linearProgram("max", VALUE, [
  [MONEY, "<=", 28],
  [PEOPLE, "<=", 28],
  ...VALUE.map((_, i): [number[], "<=", number] => [VALUE.map((_, j) => Number(i === j)), "<=", 1]),
]);
const MOST = 45;
const ORDERS = { bound: "Best bound first", deep: "Deepest first" };
const SPLITS = { half: "Closest to a half", first: "First fraction" };

/** The best plan and the bound during a search of seven projects, for two orders and two rules for splitting. */
export function SearchOrderViz() {
  const [next, setNext] = useState<"bound" | "deep">("bound");
  const [split, setSplit] = useState<"half" | "first">("half");
  const [seen, setSeen] = useState(1);
  const nodes = useMemo(() => branchAndBound(PROBLEM, { next, split }).nodes, [next, split]);
  const at = Math.min(seen, nodes.length);
  const { best, bound } = nodes[at - 1];
  const top = bound!.toNumber();
  const plan = best?.value.toNumber();
  const done = at === nodes.length;
  const firstPlan = nodes.findIndex((node) => node.best) + 1;

  const line = (of: (node: TreeNode) => number | undefined) =>
    nodes.slice(0, at).flatMap((node, i): Position[] => {
      const y = of(node);
      return y === undefined ? [] : [[i + 1, y], [i + 2, y]];
    });

  return (
    <Widget
      title="Two lines that must meet"
      about="Seven projects, with 28 units of money and 28 people. Each step looks at one box of the tree."
      result={done ? `finished after ${nodes.length}` : plan === undefined ? "no plan yet" : `gap ${Math.round(((top - plan) / plan) * 100)} %`}
      onReset={() => { setNext("bound"); setSplit("half"); setSeen(1); }}
      tries={[
        "Move the slider to the end. The bound comes down, the best plan goes up, and the search ends when they meet.",
        "Change to “Deepest first”. The first plan comes much sooner, but the bound stays high for a long time.",
        "Change the rule for splitting, and compare the number of steps.",
      ]}
    >
      <Columns>
        <Plot x={[1, MOST + 1]} y={[66, 82]} names={["boxes looked at", "value"]} label={`After ${at} boxes the best plan is worth ${plan ?? "nothing yet"} and no plan can be worth more than ${top.toFixed(1)}.`}>
          {(scale) => (
            <Inside scale={scale}>
              <polyline points={scale.points(line((node) => node.bound?.toNumber()))} strokeWidth={2.5} className={`fill-none ${ORANGE}`} />
              <polyline points={scale.points(line((node) => node.best?.value.toNumber()))} strokeWidth={2.5} className={`fill-none ${BLUE}`} />
              <Key scale={scale} at={[24, 69.5]} lines={[{ name: "no plan is above this", className: ORANGE }, { name: "best plan so far", className: BLUE }]} />
            </Inside>
          )}
        </Plot>
        <div className="space-y-4">
          <Choice label="Which box next?" value={next} options={ORDERS} onChange={setNext} />
          <Choice label="Which variable to split?" value={split} options={SPLITS} onChange={setSplit} />
          <Slider label="Boxes looked at" value={at} min={1} max={nodes.length} onChange={setSeen} />
        </div>
      </Columns>
      <Facts items={[
        { label: "Best plan so far", value: plan ?? "none" },
        { label: "No plan is above", value: Number(top.toFixed(1)) },
        { label: "First plan comes at box", value: at >= firstPlan ? firstPlan : "?" },
      ]} />
      <Remark>
        {done
          ? `No box is left. ${plan} is the best value, and this is now proved.`
          : plan === undefined
            ? "Every answer so far had a fraction in it, so there is no plan to show."
            : top - plan < 1
              ? `All values are whole, and the bound is below ${plan + 1}. So ${plan} is the best already.`
              : `You could stop here with a plan worth ${plan}. It is at most ${(top - plan).toFixed(1)} below the best one.`}
      </Remark>
    </Widget>
  );
}

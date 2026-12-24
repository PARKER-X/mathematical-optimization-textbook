"use client";

import React, { useState } from "react";
import clsx from "clsx";
import { button, Slider } from "@/components/kit/Controls";
import { LpPicture, PlanDot, viewOf } from "@/components/kit/LpPicture";
import { ORANGE_FILL } from "@/components/kit/Plot";
import { type Preset, ProblemEditor, useProblem } from "@/components/kit/ProblemEditor";
import { Remark, Widget } from "@/components/kit/Widget";
import { broken, dualOf, gapOf, type Sign, signed, solveSigned } from "@/lib/or/dual";
import { dot, Fraction } from "@/lib/or/fraction";
import { show, showConstraint, showName, showPoint } from "@/lib/or/notation";
import type { LinearProgram } from "@/lib/or/simplex";

const WORKSHOP = "max 40x1 + 50x2; 2x1 + x2 <= 100; x1 + 2x2 <= 80";

const PRESETS: Preset[] = [
  { label: "Workshop", text: WORKSHOP },
  { label: "Not enough pump casings", text: "max 40x1 + 50x2; 2x1 + x2 <= 100; x1 + 2x2 <= 80; x2 <= 10" },
  { label: "Cheapest mix", text: "min 3x1 + 2x2; 2x1 + x2 >= 8; x1 + 3x2 >= 9" },
  { label: "No best plan", text: "max 40x1 + 50x2; 2x1 - x2 <= 100; x1 - 2x2 <= 80" },
  { label: "No plan at all", text: "max 40x1 + 50x2; x1 + 2x2 <= 80; x1 + 2x2 >= 90" },
];

/** The reader moves a plan and prices. Each proves a bound on the best value, and the bounds close in on each other. */
export function BoundsMeetViz({ problem: initial = WORKSHOP }: { problem?: string }) {
  const { text, problem, error, edit } = useProblem(initial, { variables: [2, 2], constraints: 4 });
  const [moved, setMoved] = useState<{ plan?: Fraction[]; prices?: Fraction[] }>({});
  const editor = <ProblemEditor text={text} error={error} presets={PRESETS} onEdit={(value) => { edit(value); setMoved({}); }} />;
  const frame = {
    title: "Two bounds that meet",
    about: "Choose a plan, and a price for each limit. The bar shows what the two prove about the best value.",
    tries: [
      "Lower the prices as far as the products allow, then improve the plan. The gap closes from both sides, and no plan and no prices can make it negative.",
      "Watch the table while you do. The gap is what you leave idle at a price, plus what you make at a loss. It is zero only when every line is zero.",
      "Choose “No best plan”. However you set the prices, one product always costs too little, so there is no ceiling.",
    ],
  };
  if (!problem) return <Widget {...frame}>{editor}</Widget>;

  const primal = signed(problem);
  const dual = dualOf(primal);
  const best = solveSigned(primal);
  const planView = viewOf(problem, 1.3);
  const priceEnds = priceRange(primal, best.prices);
  const plan = moved.plan ?? planView.map((end) => near(end * 0.38, end));
  const prices = moved.prices ?? priceEnds.map((end, i) => near(end * startAt(i, problem.goal) * (dual.signs[i] === "<=0" ? -1 : 1), end));

  const max = problem.goal === "max";
  const value = dot(problem.objective, plan);
  const bill = dot(dual.objective, prices);
  const [planBreaks, pricesBreak] = [broken(primal, plan), broken(dual, prices)];
  const planFits = planBreaks.constraints.length === 0;
  const pricesFit = pricesBreak.constraints.length === 0 && pricesBreak.signs.length === 0;
  const gap = gapOf(problem, plan, prices);
  const drawn = dual.names.length === 2 && dual.signs.every((sign) => sign === ">=0");
  const [x, y] = [problem.names, dual.names].map((names) => names.map(showName));

  const setPlan = (j: number, to: number) => setMoved({ ...moved, plan: plan.map((old, k) => (k === j ? Fraction.of(to) : old)), prices });
  const setPrice = (i: number, to: number) => setMoved({ ...moved, plan, prices: prices.map((old, k) => (k === i ? Fraction.of(to) : old)) });

  return (
    <Widget
      {...frame}
      result={planFits && pricesFit ? `Gap: ${show(gap.total)}` : "No proof yet"}
      onReset={() => { edit(initial.split(/\s*;\s*/).join("\n")); setMoved({}); }}
    >
      <Line max={max} plan={{ value, fits: planFits }} prices={{ value: bill, fits: pricesFit }} best={best.value} />
      <div className="grid gap-6 md:grid-cols-2 print:grid-cols-2">
        <Side
          title={`The plan: ${max ? "maximize" : "minimize"} its value`}
          button="Best plan"
          disabled={!best.x || best.status !== "optimal"}
          onBest={() => setMoved({ plan: best.x!, prices })}
          sliders={x.map((name, j) => <Slider key={name} label={name} value={plan[j].toNumber()} shown={show(plan[j])} min={0} max={planView[j]} step={stepFor(planView[j])} onChange={(to) => setPlan(j, to)} />)}
        >
          <LpPicture problem={problem} view={planView} label={`Plans. Yours is ${showPoint(plan)}, ${planFits ? "allowed" : "not allowed"}.`}>
            {(scale) => <PlanDot scale={scale} at={plan} label={showPoint(plan)} />}
          </LpPicture>
        </Side>
        <Side
          title={`The prices: ${max ? "minimize" : "maximize"} the bill`}
          button="Best prices"
          disabled={!best.prices}
          onBest={() => setMoved({ plan, prices: best.prices! })}
          sliders={y.map((name, i) => {
            const [from, to] = ends(dual.signs[i], priceEnds[i]);
            return <Slider key={name} label={`${name}, for ${showConstraint(problem.constraints[i], problem.names)}`} value={prices[i].toNumber()} shown={show(prices[i])} min={from} max={to} step={stepFor(priceEnds[i])} onChange={(to) => setPrice(i, to)} />;
          })}
        >
          {drawn && (
            <LpPicture problem={dual} view={[priceEnds[0], priceEnds[1]]} label={`Prices. Yours are ${showPoint(prices)}, ${pricesFit ? "allowed" : "not allowed"}.`}>
              {(scale) => <PlanDot scale={scale} at={prices} label={showPoint(prices)} />}
            </LpPicture>
          )}
        </Side>
      </div>
      <div aria-live="polite"><Remark>{remark()}</Remark></div>

      <div className="overflow-x-auto print:break-inside-avoid" tabIndex={0} role="group" aria-label="Where the gap comes from">
        <table className="w-full border-collapse text-xs text-ink">
          <thead>
            <tr className="border-b border-[var(--border-color)] text-left align-bottom">
              {["Where the gap comes from", "Amount", max ? "Price or loss" : "Price or excess", "Part of the gap"].map((head, i) => (
                <th key={head} scope="col" className={clsx("px-1.5 py-1.5 align-bottom sm:px-2.5", i > 0 && "text-right")}>{head}</th>
              ))}
            </tr>
          </thead>
          <tbody className="font-mono">
            {gap.constraints.map(({ left, price, part }, i) => (
              // Written so that both factors are zero or more when the plan and the price are allowed
              <Row
                key={y[i]}
                name={`${problem.constraints[i].relation === ">=" ? "More than limit" : "Left over from limit"} ${i + 1}`}
                factors={problem.constraints[i].relation === ">=" ? [left.negated(), max ? price.negated() : price] : [left, max ? price : price.negated()]}
                part={part}
              />
            ))}
            {gap.variables.map(({ loss, amount, part }, j) => (
              <Row key={x[j]} name={max ? `${x[j]}, made at a loss` : `${x[j]}, used at an excess cost`} factors={[amount, max ? loss : loss.negated()]} part={part} />
            ))}
            <tr className="font-semibold">
              <th scope="row" colSpan={3} className="px-1.5 py-1.5 text-left font-sans sm:px-2.5">{max ? "Bill minus value of the plan" : "Value of the plan minus bill"}</th>
              <td className="px-1.5 py-1.5 text-right sm:px-2.5">{show(gap.total)}</td>
            </tr>
          </tbody>
        </table>
      </div>
      {editor}
    </Widget>
  );

  function remark() {
    if (!planFits) {
      const i = planBreaks.constraints[0];
      const uses = show(dot(problem!.constraints[i].coefficients, plan));
      return `${best.status === "infeasible" ? "No plan satisfies all limits. " : ""}This plan gives ${uses} where the limit says ${showConstraint(problem!.constraints[i], problem!.names)}. It cannot be carried out, so its value of ${show(value)} proves nothing.`;
    }
    if (!pricesFit) {
      const j = pricesBreak.constraints[0];
      const costs = show(dot(dual.constraints[j].coefficients, prices));
      const why = best.status === "unbounded" ? " That happens at any prices, because this problem has no best value." : "";
      return max
        ? `One unit of ${x[j]} costs only ${costs} at these prices and brings ${show(problem!.objective[j])}. So the bill of ${show(bill)} is no ceiling for the value of a plan.${why}`
        : `One unit of ${x[j]} saves ${costs} at these prices and costs only ${show(problem!.objective[j])}. So the bill of ${show(bill)} is no floor for the cost of a plan.${why}`;
    }
    if (gap.total.sign === 0) return `Both are ${show(value)}. The prices prove that no plan is better, and the plan proves that no allowed prices give a ${max ? "lower" : "higher"} bill. So both are optimal.`;
    const [low, high] = max ? [value, bill] : [bill, value];
    return `The plan shows that ${show(value)} can be reached. The prices show that no plan is ${max ? "worth more" : "cheaper"} than ${show(bill)}. So the best value lies between ${show(low)} and ${show(high)}.`;
  }
}

function Row({ name, factors, part }: { name: string; factors: Fraction[]; part: Fraction }) {
  return (
    <tr className="border-b border-hairline">
      <th scope="row" className="px-1.5 py-1.5 text-left font-sans font-normal sm:px-2.5">{name}</th>
      {factors.map((factor, i) => (
        <td key={i} className={clsx("px-1.5 py-1.5 text-right sm:px-2.5", factor.sign < 0 && "text-red-700 dark:text-red-400")}>{show(factor)}</td>
      ))}
      <td className="px-1.5 py-1.5 text-right font-semibold sm:px-2.5">{show(part)}</td>
    </tr>
  );
}

function Side({ title, button: name, disabled, onBest, sliders, children }: { title: string; button: string; disabled: boolean; onBest: () => void; sliders: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="flex min-w-0 flex-col gap-3">
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs font-semibold text-ink">{title}</p>
        <button type="button" className={clsx(button, "disabled:opacity-40 print:hidden")} disabled={disabled} onClick={onBest}>{name}</button>
      </div>
      {children}
      <div className="space-y-2">{sliders}</div>
    </div>
  );
}

const [WIDTH, LEFT, RIGHT] = [640, 14, 626];

/** The two values on one line. What neither has ruled out is shaded. */
function Line({ max, plan, prices, best }: { max: boolean; plan: { value: Fraction; fits: boolean }; prices: { value: Fraction; fits: boolean }; best: Fraction | null }) {
  const values = [plan.value, prices.value].map((value) => value.toNumber());
  const [from, to] = [Math.min(0, ...values), Math.max(1, (best?.toNumber() ?? 0) * 1.6, ...values)];
  const at = (value: number) => LEFT + ((value - from) / (to - from)) * (RIGHT - LEFT);
  const spots = values.map(at);
  // Text beside the drawing, not in it, so that it keeps its size on a phone
  const label = (spot: number, text: string) => {
    const share = (100 * spot) / WIDTH;
    const style = share < 40 ? { marginLeft: `${share}%` } : share > 60 ? { marginRight: `${100 - share}%`, textAlign: "right" as const } : { textAlign: "center" as const, marginLeft: `${2 * share - 100}%` };
    return <p className="whitespace-nowrap text-xs font-semibold text-ink" style={style}>{text}</p>;
  };
  return (
    <div className="overflow-hidden print:break-inside-avoid">
      {label(spots[0], `Plan ${show(plan.value)}${plan.fits ? ": can be reached" : ": not possible"}`)}
      <svg viewBox={`0 0 ${WIDTH} 24`} aria-hidden className="w-full select-none">
        <line x1={LEFT} x2={RIGHT} y1={12} y2={12} strokeWidth={2} className="stroke-hairline" />
        {plan.fits && prices.fits && <line x1={spots[0]} x2={spots[1]} y1={12} y2={12} strokeWidth={10} className="stroke-ink opacity-20" />}
        {[plan, prices].map(({ fits }, i) => (
          <circle key={i} cx={spots[i]} cy={12} r={7} strokeWidth={2} className={fits ? clsx(ORANGE_FILL, "stroke-surface") : "fill-surface stroke-ink [stroke-dasharray:2_2]"} />
        ))}
      </svg>
      {label(spots[1], `Bill ${show(prices.value)}${prices.fits ? (max ? ": no plan is worth more" : ": no plan is cheaper") : ": proves nothing"}`)}
    </div>
  );
}

/** The largest size each price slider needs: past the best price, and past where one limit alone would pay for a product. */
function priceRange({ objective, constraints }: LinearProgram, best: Fraction[] | null) {
  const largest = Math.max(...objective.map((c) => Math.abs(c.toNumber())), 1);
  return constraints.map(({ coefficients }, i) => {
    const alone = objective.flatMap((c, j) => (coefficients[j].sign === 0 ? [] : [Math.abs(c.over(coefficients[j]).toNumber())]));
    const end = Math.max(2 * Math.abs(best?.[i].toNumber() ?? 0), ...alone);
    const step = stepFor((end || largest) * 1.1);
    return Number((Math.ceil(((end || largest) * 1.1) / step) * step).toPrecision(6));
  });
}

/** High prices for a ceiling and low ones for a floor, so that the first bill is often allowed but not yet a good one */
function startAt(i: number, goal: "max" | "min") {
  return goal === "max" ? [0.36, 0.68][i % 2] : [0.25, 0.1][i % 2];
}

function ends(sign: Sign, size: number): [number, number] {
  return sign === ">=0" ? [0, size] : sign === "<=0" ? [-size, 0] : [-size, size];
}

/** Round steps, about fifty of them */
function stepFor(length: number) {
  const power = 10 ** Math.floor(Math.log10(length / 40));
  return Number(([5, 2, 1].find((size) => size * power <= length / 40)! * power).toPrecision(1));
}

function near(value: number, length: number) {
  const step = stepFor(length);
  return Fraction.of(Number((Math.round(value / step) * step).toPrecision(6)));
}

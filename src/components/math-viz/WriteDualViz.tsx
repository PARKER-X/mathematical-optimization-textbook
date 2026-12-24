"use client";

import React, { useState } from "react";
import clsx from "clsx";
import { button, Choice } from "@/components/kit/Controls";
import { type Preset, ProblemEditor, useProblem } from "@/components/kit/ProblemEditor";
import { Remark, Widget } from "@/components/kit/Widget";
import { dualOf, type Sign, signed, type SignedProgram, solveSigned } from "@/lib/or/dual";
import type { Fraction } from "@/lib/or/fraction";
import { show, showConstraint, showName, showPoint, showSum } from "@/lib/or/notation";
import type { LinearProgram } from "@/lib/or/simplex";

interface Example extends Preset {
  signs?: Sign[];
}

const FIRST = "min 2x1 + 3x2; x1 + x2 >= 4; 2x1 - x2 = 1";

const PRESETS: Example[] = [
  { label: "One of each kind", text: FIRST, signs: [">=0", "free"] },
  { label: "Workshop", text: "max 40x1 + 50x2; 2x1 + x2 <= 100; x1 + 2x2 <= 80" },
  { label: "Three power plants", text: "min 20x1 + 35x2 + 80x3; x1 + x2 + x3 = 260; x1 <= 150; x2 <= 100; x3 <= 200" },
  { label: "No best plan", text: "max 40x1 + 50x2; 2x1 - x2 <= 100; x1 - 2x2 <= 80" },
  { label: "Both impossible", text: "max x1 + x2; x1 - x2 <= -1; x2 - x1 <= -1" },
];

const RELATIONS = { "<=": "≤", ">=": "≥", "=": "=" };
const SIGN_NAMES: Record<Sign, string> = { ">=0": "≥ 0", "<=0": "≤ 0", free: "any" };

/** Writes the dual of any small problem line by line, with the reason for every sign, and compares the two answers. */
export function WriteDualViz() {
  const { text, problem, error, edit } = useProblem(FIRST, { variables: [1, 4], constraints: 5 });
  const [chosen, setChosen] = useState<Sign[]>(PRESETS[0].signs!);
  const [line, setLine] = useState(0);

  const change = (to: string) => {
    const example = PRESETS.find((preset) => preset.text.split("; ").join("\n") === to);
    if (example) setChosen(example.signs ?? []);
    edit(to);
    setLine(0);
  };
  const frame = {
    title: "Write the dual",
    about: "Every limit becomes a price and every variable becomes a limit. Choose a line of the dual to see where it comes from and why its sign is what it is.",
    tries: [
      "Change a sign in your problem, or say that a variable may be anything, and watch which single line of the dual changes.",
      "Take the dual twice. You are back at the first problem.",
      "Try “No best plan” and “Both impossible”. The last line says which of the four possible cases you are in.",
    ],
  };
  const editor = <ProblemEditor text={text} error={error} presets={PRESETS} onEdit={change} />;
  if (!problem) return <Widget {...frame}>{editor}</Widget>;

  const primal = signed(problem, problem.names.map((_, j) => chosen[j] ?? ">=0"));
  const dual = dualOf(primal);
  const answers = [solveSigned(primal), solveSigned(dual)];
  // The lines of the dual: its objective, a limit for each variable, a sign for each price
  const lines = [
    { row: "objective", dual: `${dual.goal === "max" ? "Maximize" : "Minimize"} ${showSum(dual.objective, dual.names)}`, from: ["right"] },
    ...dual.constraints.map((constraint, j) => ({ row: "limit", dual: showConstraint(constraint, dual.names), from: [`x${j}`] })),
    ...dual.names.map((name, i) => ({ row: "sign", dual: signText(name, dual.signs[i]), from: [`limit${i}`] })),
  ];
  const at = Math.min(line, lines.length - 1);
  const from = lines[at].from[0];

  return (
    <Widget {...frame} onReset={() => { edit(FIRST.split("; ").join("\n")); setChosen(PRESETS[0].signs!); setLine(0); }}>
      <div className="grid gap-5 md:grid-cols-2 print:grid-cols-2">
        <div className="min-w-0">
          <p className="mb-1.5 text-xs font-semibold text-ink">Your problem</p>
          <div className="space-y-1 overflow-x-auto font-mono text-[13px] text-ink">
            <p className="px-2 py-1">{primal.goal === "max" ? "Maximize" : "Minimize"} <Terms problem={primal} coefficients={primal.objective} mark={from} /></p>
            {primal.constraints.map((constraint, i) => (
              <p key={i} className={clsx("rounded px-2 py-1", from === `limit${i}` && MARKED)}>
                <Terms problem={primal} coefficients={constraint.coefficients} mark={from} /> {RELATIONS[constraint.relation]}{" "}
                <span className={clsx("rounded", from === "right" && MARKED)}>{show(constraint.rhs)}</span>
              </p>
            ))}
            <p className="px-2 py-1">{primal.names.map((name, j) => <span key={name} className={clsx("mr-3 rounded", from === `x${j}` && MARKED)}>{signText(name, primal.signs[j])}</span>)}</p>
          </div>
        </div>
        <div className="min-w-0">
          <p className="mb-1.5 text-xs font-semibold text-ink">Its dual</p>
          <div role="group" aria-label="Lines of the dual" className="space-y-1 overflow-x-auto font-mono text-[13px]">
            {lines.map(({ dual: words }, i) => (
              <button key={i} type="button" aria-pressed={i === at} onClick={() => setLine(i)} className={clsx("block w-full rounded border px-2 py-1 text-left text-ink", i === at ? `border-[var(--border-color)] ${MARKED}` : "border-transparent hover:border-hairline")}>
                {words}
              </button>
            ))}
          </div>
        </div>
      </div>
      <div aria-live="polite" className="print:hidden"><Remark>{why(primal, dual, at)}</Remark></div>
      <ul className="hidden list-disc space-y-1 pl-5 text-[13px] text-ink print:block">
        {lines.map((_, i) => <li key={i}>{why(primal, dual, i)}</li>)}
      </ul>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4 print:grid-cols-2">
        {primal.names.map((name, j) => (
          <Choice key={name} label={`${showName(name)} may be`} value={primal.signs[j]} options={SIGN_NAMES} onChange={(sign) => setChosen(primal.signs.map((old, k) => (k === j ? sign : old)))} />
        ))}
      </div>

      <div className="grid gap-2 sm:grid-cols-2 print:grid-cols-2">
        {[primal, dual].map((one, k) => (
          <p key={k} className="rounded border border-hairline bg-paper/70 p-2.5 text-xs text-ink">
            <span className="text-muted">{k === 0 ? "Your problem" : "Its dual"}: </span>
            <strong>{outcome(answers[k])}</strong>{answers[k].status === "optimal" && <> at {showPoint(answers[k].x!)}</>}
          </p>
        ))}
      </div>
      <Remark>{verdict(primal, answers[0].status, answers[1].status)}</Remark>
      <button type="button" className={`${button} print:hidden`} onClick={() => { change(written(dual)); setChosen(dual.signs); }}>Take the dual again</button>
      {editor}
    </Widget>
  );
}

const MARKED = "bg-[#f47230]/20 dark:bg-[#e76624]/30";

/** A sum in which the factor of one variable can be marked */
function Terms({ problem, coefficients, mark }: { problem: LinearProgram; coefficients: Fraction[]; mark: string }) {
  const used = coefficients.flatMap((value, j) => (value.sign === 0 ? [] : [j]));
  if (used.length === 0) return <>0</>;
  return (
    <>
      {used.map((j, k) => {
        const alone = showSum([coefficients[j]], [problem.names[j]]);
        const minus = alone.startsWith("−");
        return (
          <React.Fragment key={j}>
            {k > 0 && (minus ? " − " : " + ")}
            <span className={clsx("rounded", mark === `x${j}` && MARKED)}>{k > 0 && minus ? alone.slice(1) : alone}</span>
          </React.Fragment>
        );
      })}
    </>
  );
}

function signText(name: string, sign: Sign) {
  return sign === "free" ? `${showName(name)} any number` : `${showName(name)} ${SIGN_NAMES[sign]}`;
}

/** The reason for one line of the dual */
function why(primal: SignedProgram, dual: SignedProgram, line: number) {
  const max = primal.goal === "max";
  const [bound, order] = max ? ["ceiling", "≤"] : ["floor", "≥"];
  if (line === 0) {
    return `Add up the limits, each times its price. The right-hand sides then add up to ${showSum(dual.objective, dual.names)}, and that is the ${bound} for your objective. We want the ${max ? "lowest ceiling" : "highest floor"}, so we ${max ? "minimize" : "maximize"} it.`;
  }
  if (line <= primal.names.length) {
    const j = line - 1;
    const [name, constraint] = [showName(primal.names[j]), dual.constraints[j]];
    const left = showSum(constraint.coefficients, dual.names);
    const c = show(constraint.rhs);
    const start = `In the sum of the limits, ${name} gets the factor ${left}. In your objective it has the factor ${c}.`;
    if (primal.signs[j] === "free") return `${start} ${name} may be anything, so if the two factors differed, some value of ${name} would push your objective past the ${bound}. They must be equal.`;
    const positive = primal.signs[j] === ">=0";
    return `${start} ${name} is never ${positive ? "negative" : "positive"}, so the sum stays on the right side of your objective when its factor is ${(positive === max) ? "at least" : "at most"} ${c}.`;
  }
  const i = line - 1 - primal.names.length;
  const constraint = primal.constraints[i];
  const name = showName(dual.names[i]);
  const written = showConstraint(constraint, primal.names);
  if (constraint.relation === "=") return `${written} is an equation. It stays true when it is multiplied by any number, so ${name} may have either sign.`;
  const right = dual.signs[i] === ">=0";
  return right
    ? `The ${bound} needs a sum with ${order}, and ${written} already points that way. Only a multiplier of zero or more keeps the sign, so ${name} ≥ 0.`
    : `The ${bound} needs a sum with ${order}, but ${written} points the other way. A negative multiplier turns the sign around, so ${name} ≤ 0.`;
}

function outcome({ status, value }: { status: string; value: Fraction | null }) {
  return status === "optimal" ? `best value ${show(value!)}` : status === "unbounded" ? "no best value, it is unbounded" : "no solution";
}

function verdict(primal: SignedProgram, first: string, second: string) {
  if (first === "optimal") return "Both have a best value, and it is the same number. This is strong duality.";
  if (first === "unbounded") return `Your objective has no limit, so there is no ${primal.goal === "max" ? "ceiling" : "floor"}, and no prices satisfy the dual.`;
  if (second === "unbounded") return "Your limits contradict each other. The dual shows it: some prices improve its objective for ever.";
  return "Neither has a solution. This is the fourth case: the limits of both contradict each other.";
}

/** A problem as a reader would type it */
function written({ goal, objective, constraints, names }: LinearProgram) {
  const sum = (coefficients: Fraction[]) =>
    coefficients.map((value, j) => `${value.sign < 0 ? "-" : "+"} ${value.abs()}${names[j]}`).filter((_, j) => coefficients[j].sign !== 0).join(" ").replace(/^\+ /, "").replace(/(^|\s)1(?=[a-z])/g, "$1") || `0${names[0]}`;
  return [`${goal} ${sum(objective)}`, ...constraints.map(({ coefficients, relation, rhs }) => `${sum(coefficients)} ${relation} ${rhs}`)].join("\n");
}

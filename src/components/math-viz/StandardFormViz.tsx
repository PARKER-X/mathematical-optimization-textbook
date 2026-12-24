"use client";

import React, { useState } from "react";
import clsx from "clsx";
import { Choice } from "@/components/kit/Controls";
import { type Preset, ProblemEditor, useProblem } from "@/components/kit/ProblemEditor";
import { AtStep, Steps } from "@/components/kit/Steps";
import { Remark, Widget } from "@/components/kit/Widget";
import { type Sign, signed, solveSigned } from "@/lib/or/dual";
import { ONE } from "@/lib/or/fraction";
import { show, showConstraint, showName, showSum } from "@/lib/or/notation";
import { type Conversion, readBack, toStandardForm } from "@/lib/or/standard-form";

interface Example extends Preset {
  signs?: Sign[];
}

const FIRST = "max 40x1 + 50x2 - 8z; 2x1 + x2 - z = 100; x1 + 2x2 <= 80; x2 >= 10";

const PRESETS: Example[] = [
  { label: "Workshop that rents hours", text: FIRST, signs: [">=0", ">=0", "free"] },
  { label: "A little of everything", text: "min 3x1 - 2x2 + x3; x1 + x2 + x3 >= 4; x1 - x2 <= 6; x2 + 2x3 = 3; x1 >= -5", signs: ["free", "<=0", ">=0"] },
  { label: "Nothing to do but slacks", text: "max 40x1 + 50x2; 2x1 + x2 <= 100; x1 + 2x2 <= 80" },
  { label: "No best plan", text: "max x1 + x2; x1 - x2 = 2", signs: ["free", "free"] },
];

const SIGN_NAMES: Record<Sign, string> = { ">=0": "≥ 0", "<=0": "≤ 0", free: "any" };
const CHANGED = "rounded bg-[#f47230]/20 dark:bg-[#e76624]/30";

/** Converts the reader's problem one rule at a time, solves the result, and translates the answer back. */
export function StandardFormViz() {
  const { text, problem, error, edit } = useProblem(FIRST, { variables: [1, 4], constraints: 5 });
  const [chosen, setChosen] = useState<Sign[]>(PRESETS[0].signs!);
  const [step, setStep] = useState(0);

  const change = (to: string) => {
    const example = PRESETS.find((preset) => preset.text.split("; ").join("\n") === to);
    if (example) setChosen(example.signs ?? []);
    edit(to);
    setStep(0);
  };
  const editor = <ProblemEditor text={text} error={error} help="First the objective, then one constraint per line. Say above which variables may be negative." presets={PRESETS} onEdit={change} />;
  const frame = {
    title: "Bring it into standard form",
    about: "One rule at a time, until only equations and variables of zero or more are left. What a step has changed is marked.",
    tries: [
      "Go to the end and read the last line: the answer of the new problem, translated back into your own variables.",
      "Say that a variable may be anything, and one column becomes two. Then give it a lower limit in your problem, such as x1 >= -5, and one column is enough.",
      "Choose “No best plan”. Splitting does not hide it: the new problem has no best plan either.",
    ],
  };
  if (!problem) return <Widget {...frame}>{editor}</Widget>;

  const given = signed(problem, problem.names.map((_, j) => chosen[j] ?? ">=0"));
  const steps = toStandardForm(given);
  const last = steps.length - 1;
  const at = Math.min(step, last);
  const end = steps[last];
  const answer = solveSigned(end.program);
  const plan = answer.x && answer.status === "optimal" ? readBack(end, answer.x) : null;

  return (
    <Widget
      {...frame}
      result={`${end.program.names.length} columns, ${end.program.constraints.length} equations`}
      onReset={() => change(FIRST.split("; ").join("\n"))}
    >
      <AtStep step={at} last={last}>{(step) => <Written state={steps[step]} />}</AtStep>
      <Steps step={at} last={last} onStep={setStep} explain={(step) => <p>{explain(steps, step)}</p>} />
      <div className="rounded border border-hairline bg-paper/70 p-3">
        <Remark>
          {plan && answer.x ? (
            <>
              <strong>Best point of the new problem:</strong> {end.program.names.map((name, k) => `${showName(name)} = ${show(answer.x![k])}`).join(", ")}, worth {show(answer.value!)}
              {end.constant.sign !== 0 && <> and the constant {show(end.constant)}</>}. <strong>In your variables:</strong> {given.names.map((name, j) => `${showName(name)} = ${show(plan[j])}`).join(", ")}, worth {show(answer.value!.plus(end.constant))}.
            </>
          ) : answer.status === "infeasible" ? "The new problem has no solution, and so yours has none either." : "The value of the new problem has no limit, and so yours has none either."}
        </Remark>
      </div>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4 print:grid-cols-4">
        {given.names.map((name, j) => (
          <Choice key={name} label={`${showName(name)} may be`} value={given.signs[j]} options={SIGN_NAMES} onChange={(sign) => { setChosen(given.signs.map((old, k) => (k === j ? sign : old))); setStep(0); }} />
        ))}
      </div>
      {editor}
    </Widget>
  );
}

/** The problem as it stands after a step */
function Written({ state: { program, constant, changed } }: { state: Conversion }) {
  const fresh = changed.flatMap(({ into }) => into);
  const sum = showSum(program.objective, program.names);
  return (
    <div className="space-y-1 overflow-x-auto font-mono text-[13px] text-ink print:break-inside-avoid" tabIndex={0} role="group" aria-label="The problem after this step">
      <p className="whitespace-nowrap py-0.5">{program.goal === "max" ? "Maximize" : "Minimize"} <Marked text={constant.sign === 0 ? sum : `${show(constant)}${sum.startsWith("−") ? ` − ${sum.slice(1)}` : ` + ${sum}`}`} names={fresh} /></p>
      {program.constraints.map((constraint, i) => <p key={i} className="whitespace-nowrap py-0.5 pl-4"><Marked text={showConstraint(constraint, program.names)} names={fresh} /></p>)}
      <p className="py-0.5 pl-4">
        {program.names.map((name, j) => (
          <span key={name} className={clsx("mr-3 inline-block", fresh.includes(name) && CHANGED)}>{showName(name)} {program.signs[j] === "free" ? "any number" : SIGN_NAMES[program.signs[j]]}</span>
        ))}
      </p>
    </div>
  );
}

/** Marks the new variables in a line */
function Marked({ text, names }: { text: string; names: string[] }) {
  const shown = names.map(showName);
  if (shown.length === 0) return <>{text}</>;
  // Longest first, so that x₁₂ is not read as x₁. A letter must not follow or come before.
  const parts = text.split(new RegExp(`(${[...shown].sort((a, b) => b.length - a.length).join("|")})(?![₀-₉′⁺⁻])`));
  return <>{parts.map((part, i) => (shown.includes(part) ? <span key={i} className={CHANGED}>{part}</span> : <React.Fragment key={i}>{part}</React.Fragment>))}</>;
}

function explain(steps: Conversion[], index: number): string {
  const { rule, changed } = steps[index];
  const list = (texts: string[]) => (texts.length < 2 ? texts.join("") : `${texts.slice(0, -1).join(", ")} and ${texts[texts.length - 1]}`);
  if (rule === "given") return steps.length === 1 ? "This is standard form already: only equations, and every variable is zero or more." : "Your problem as it is written.";
  if (rule === "shift")
    return `${list(changed.map(({ name, into, by }) => `${showName(name)} starts at ${show(by!)}, so write ${showName(name)} = ${show(by!)}${showTerm(into[0])}`))}. The new variable starts at zero, and the lower limit is no longer needed. What the fixed part uses or earns has moved to the right-hand sides and into the constant.`;
  if (rule === "turn")
    return `${list(changed.map(({ name, into }) => `${showName(name)} is never positive, so write ${showName(name)} = −${showName(into[0])}`))}. The column changes its sign, and the new variable is zero or more.`;
  if (rule === "split")
    return `${list(changed.map(({ name, into }) => `${showName(name)} may have either sign, so write ${showName(name)} = ${showName(into[0])} − ${showName(into[1])}`))}. The two new columns are the same except for the sign.`;
  const { program } = steps[index - 1];
  const names = (sign: "<=" | ">=") => list(changed.filter(({ index }) => program.constraints[index].relation === sign).map(({ into }) => showName(into[0])));
  return [
    names("<=") && `What is left over in a limit with ≤ becomes a variable of its own: ${names("<=")}.`,
    names(">=") && `What is more than needed in a limit with ≥ is taken away: ${names(">=")}.`,
    "Now every limit is an equation.",
  ].filter(Boolean).join(" ");
}

function showTerm(name: string) {
  return ` + ${showSum([ONE], [name])}`;
}

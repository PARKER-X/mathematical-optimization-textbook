import React from "react";
import loadHighs from "highs";
import { Challenges, ModelTest, PlanByHand, Sorter } from "@/components/widgets";
import { type StudyName, studyOf } from "@/lib/cases/studies";
import { type Plan, shown, solveStudy, type Study } from "@/lib/cases/study";
import { solveModel } from "@/lib/solver/highs";

/**
 * The parts of a case study. Everything about a case stands in src/lib/cases/studies. Best plans and challenges are
 * solved with HiGHS when the site is built, so the page opens with them and prints them.
 */
const zero = "–";

interface Props {
  study: StudyName;
}

/** The message that starts a case */
export function CaseMessage({ study }: Props) {
  const { title, message } = studyOf(study);
  return (
    <figure className="not-prose brutal-card my-7 p-4 sm:p-6 print:break-inside-avoid">
      <figcaption className="mb-3 border-b border-hairline pb-2.5 text-xs text-muted">
        <span className="block font-serif text-base font-bold text-ink">{title}</span>
        From {message.from}
      </figcaption>
      <blockquote className="text-[15px] leading-relaxed text-ink">{message.parts.map(({ text }) => text).join(" ")}</blockquote>
    </figure>
  );
}

/** The reader finds decision, goal, limits and data in the message */
export function CaseSort({ study }: Props) {
  const { message } = studyOf(study);
  return (
    <Sorter
      title="Sort the message"
      about="Here is the message again, sentence by sentence. Say what each one is for."
      question="What does this sentence give us?"
      roles={{ decision: "A decision", goal: "The goal", limit: "A limit", data: "Data", aside: "Not needed" }}
      parts={message.parts}
      tries={[
        "Ask for each sentence: could the answer to this message change if the sentence were different?",
        "Some sentences do two jobs, for example a limit with a number in it. Pick the job that matters more, then compare.",
      ]}
    />
  );
}

/** The reader tells variables from data and from things that follow */
export function CaseNames({ study }: Props) {
  const { names } = studyOf(study);
  return (
    <Sorter
      title="What deserves a name?"
      about="Each of these could stand in a model. Say what it is."
      question="What is it?"
      roles={{ variable: "A decision variable", derived: "Follows from the decisions", data: "Data", vague: "Too vague" }}
      parts={names}
      tries={[
        "Ask who sets the value. If it is the person who wrote the message, it is a decision. If it is somebody else, it is data.",
        "Ask for the unit. Something without a unit cannot be a variable.",
      ]}
    />
  );
}

export function CaseModel({ study }: Props) {
  return <ModelTest study={study} />;
}

export async function CasePlan({ study: name }: Props) {
  const highs = await loadHighs();
  const { x, value } = solveStudy((model) => solveModel(highs, model), studyOf(name));
  return <PlanByHand study={name} best={{ x: x!, value: value! }} />;
}

export async function CaseChallenges({ study: name }: Props) {
  const highs = await loadHighs();
  const study: Study = studyOf(name);
  const solve = (change: object) => solveStudy((model) => solveModel(highs, model), study, change);
  const { show, label } = study.value;
  const yesNo = new Set(study.model?.(study.data).kinds.filter((line) => line.startsWith("yesno")).flatMap((line) => line.slice(6).split(", ")));
  const before = solve({});
  const items = study.challenges.map(({ name: title, news, change, why }) => {
    const after = solve(change);
    const names = study.compare ?? [...new Set([...Object.keys(before.x!), ...Object.keys(after.x ?? {})])];
    const all = names.map((key) => ({ label: study.labels[key], before: tell(key, before.x), after: tell(key, after.x) }));
    const moved = after.x !== null && names.some((key) => Math.abs((before.x![key] ?? 0) - (after.x![key] ?? 0)) > 1e-4);
    return {
      name: title,
      news,
      outcome: after.x === null ? ("none" as const) : moved ? ("changes" as const) : ("stays" as const),
      value: after.value === null ? "" : show(after.value),
      // Without the lines that are zero both times
      rows: all.filter((row) => row.before !== zero || row.after !== zero),
      conflict: after.conflict,
      why: why(before, after),
    };
  });
  return <Challenges value={label} before={show(before.value!)} items={items} />;

  function tell(key: string, plan: Plan | null) {
    return yesNo.has(key) ? (plan?.[key] ? "yes" : zero) : shown(plan?.[key] ?? 0).replace(/^0$/, zero);
  }
}

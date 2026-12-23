"use client";

import React, { useState } from "react";
import { CableMap } from "@/components/case-study/CableMap";
import { Bars } from "@/components/kit/Bars";
import { button, Checkbox, Slider } from "@/components/kit/Controls";
import { Columns, Facts, Remark, Widget } from "@/components/kit/Widget";
import { type StudyName, studyOf } from "@/lib/cases/studies";
import { judge, type Plan, shown } from "@/lib/cases/study";

/** The reader makes a plan and sees what it uses, what it is worth and how far the best plan is. */
export function PlanByHand({ study: name, best }: { study: StudyName; best: { x: Plan; value: number } }) {
  const study = studyOf(name);
  const { data, hand, value: { label, show, goal } } = study;
  const knobs = hand.knobs(data);
  const start = Object.fromEntries(knobs.map((knob) => [knob.name, knob.start ?? 0]));
  const [set, setSet] = useState<Plan>(start);

  const plan = hand.complete(set, data);
  const { value, limits } = judge(study, plan);
  const broken = limits.filter((limit) => limit.broken);
  const away = goal === "max" ? best.value - value : value - best.value;
  const bars = limits.filter((limit) => limit.bar);

  return (
    <Widget
      title="Plan by hand"
      about={hand.about}
      result={broken.length ? "Not possible" : `${label}: ${show(value)}`}
      onReset={() => setSet(start)}
      tries={hand.tries}
    >
      <Columns>
        <div className="space-y-3">
          {knobs.map(({ name: knob, label: text, min = 0, max, step = 1, unit = "", yesNo }) =>
            yesNo ? (
              <Checkbox key={knob} checked={set[knob] === 1} onChange={(on) => setSet({ ...set, [knob]: Number(on) })}>{text}</Checkbox>
            ) : (
              <Slider key={knob} label={text} value={set[knob]} shown={`${shown(set[knob])} ${unit}`} min={min} max={max} step={step} onChange={(next) => setSet({ ...set, [knob]: next })} />
            )
          )}
          <button type="button" onClick={() => setSet(hand.settings?.(best.x) ?? Object.fromEntries(knobs.map((knob) => [knob.name, best.x[knob.name]])))} className={`${button} print:hidden`}>
            Show the best plan
          </button>
        </div>
        <div className="space-y-4">
          {name === "network" && <CableMap plan={plan} />}
          {bars.length > 0 && <Bars items={bars.map((limit) => ({ label: limit.name, value: Math.max(0, Math.min(limit.used, limit.of)), of: limit.of, shown: `${shown(limit.used)} of ${shown(limit.of)} ${limit.unit ?? ""}` }))} />}
          {hand.watch && <Facts items={hand.watch(plan, data)} />}
        </div>
      </Columns>
      <div aria-live="polite" className="min-h-12">
        {broken.length > 0 ? (
          <ul className="list-disc space-y-1 pl-4 text-[13px] leading-relaxed text-ink">
            {broken.map((limit) => <li key={limit.name}>{limit.broken}</li>)}
          </ul>
        ) : (
          <Remark>
            The plan keeps every rule. {label}: {show(value)}.{" "}
            {show(value) === show(best.value) ? "No plan is better." : `The best plan is ${goal === "max" ? "higher" : "lower"} by ${show(away)}.`}
          </Remark>
        )}
      </div>
    </Widget>
  );
}

"use client";

import React, { useState } from "react";
import clsx from "clsx";
import { Checkbox, Choice } from "@/components/kit/Controls";
import { AtStep, Steps } from "@/components/kit/Steps";
import { Widget } from "@/components/kit/Widget";
import { follow, PLACES, type Step, type Trouble, TROUBLES } from "@/lib/service/follow";
import type { Job } from "@/lib/service/job-table";

const NAMES = Object.fromEntries(Object.entries(TROUBLES).map(([key, { name }]) => [key, name])) as Record<Trouble, string>;

const time = (seconds: number) => (seconds >= 3600 ? "1 h" : `${seconds} s`);

/** The messages between the parts of the service, from top to bottom. Later ones keep their place but stay hidden. */
function Messages({ steps, step }: { steps: Step[]; step: number }) {
  return (
    <div className="text-[11px] leading-tight text-ink">
      <div className="grid grid-cols-[2.2rem_repeat(5,minmax(0,1fr))] text-center font-semibold" aria-hidden>
        <span />
        {PLACES.map((place) => {
          const active = place === steps[step].from || place === steps[step].to;
          return <span key={place} className={clsx("mx-0.5 flex items-center justify-center rounded border px-0.5 py-1", active ? "border-[var(--border-color)] bg-[#5eead4] text-slate-950" : "border-hairline bg-paper")}>{place}</span>;
        })}
      </div>
      <div className="relative">
        <div className="absolute inset-0 grid grid-cols-[2.2rem_repeat(5,minmax(0,1fr))]" aria-hidden>
          <span />
          {PLACES.map((place) => <span key={place} className="mx-auto w-px bg-hairline" />)}
        </div>
        <ol>
        {steps.map(({ at, from, to, label, bad }, i) => {
          const [a, b] = [PLACES.indexOf(from), PLACES.indexOf(to)];
          const [left, right] = [Math.min(a, b), Math.max(a, b)];
          const width = right - left + 1;
          const color = bad ? "border-[#f47230] dark:border-[#e76624]" : "border-[#257de0] dark:border-[#338ced]";
          return (
            <li
              key={i}
              aria-current={i === step ? "step" : undefined}
              className={clsx("relative grid grid-cols-[2.2rem_repeat(5,minmax(0,1fr))] items-end rounded", i > step && "invisible", i === step && "bg-[#5eead4]/25 print:bg-transparent")}
            >
              <span className="self-center pl-0.5 font-mono text-[10px] text-muted">{i === 0 || at !== steps[i - 1].at ? time(at) : ""}</span>
              <span className="sr-only">{from === to ? `${from}: ` : `${from} to ${to}: `}</span>
              {from === to ? (
                <span style={{ gridColumn: a + 2 }} className={clsx("my-1 justify-self-center rounded border-[1.5px] bg-surface px-1 py-0.5 text-center font-semibold", color)}>{label}</span>
              ) : (
                <span style={{ gridColumn: `${left + 2} / span ${width}`, paddingInline: `${50 / width}%` }} className="block text-center">
                  <span className="inline-block bg-surface px-0.5 pt-1">{label}{bad && " ✕"}</span>
                  <span className={clsx("relative mb-1.5 block border-t-[1.5px]", color, bad && "border-dashed")} aria-hidden>
                    <span className={clsx("absolute -top-[4.5px] h-[7px] w-[7px] border-t-[1.5px]", color, b > a ? "right-0 rotate-45 border-r-[1.5px]" : "left-0 -rotate-45 border-l-[1.5px]")} />
                  </span>
                </span>
              )}
            </li>
          );
        })}
        </ol>
      </div>
    </div>
  );
}

function Rows({ jobs, now }: { jobs: Job[]; now: number }) {
  const until = ({ state, leaseUntil }: Job) => (state !== "running" || leaseUntil === null ? "–" : `${leaseUntil} s${leaseUntil < now ? ", run out" : ""}`);
  return (
    <div className="space-y-2">
      <p className="text-xs font-semibold text-ink">The job table</p>
      {jobs.length === 0 && <p className="rounded border border-dashed border-hairline p-3 text-xs text-muted">No rows. The service knows of no job.</p>}
      {jobs.map((job) => (
        <dl key={job.id} className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-0.5 rounded border border-hairline bg-paper/70 p-2.5 text-xs text-ink">
          {[
            ["job", `${job.id}, key “${job.key}”`],
            ["state", job.queued ? job.state : `${job.state}, but in no line`],
            ["attempt", String(job.attempt)],
            ["claim until", until(job)],
            [job.answer ? "answer" : "problem", job.answer ?? job.problem ?? "–"],
          ].map(([name, value]) => (
            <React.Fragment key={name}>
              <dt className="text-muted">{name}</dt>
              <dd className={clsx("font-mono", name === "state" && "font-bold")}>{value}</dd>
            </React.Fragment>
          ))}
        </dl>
      ))}
    </div>
  );
}

export function FollowJobViz() {
  const [trouble, setTrouble] = useState<Trouble>("none");
  const [ruled, setRuled] = useState(true);
  const [step, setStep] = useState(0);
  const { steps, ending, good } = follow(trouble, ruled);
  const last = steps.length - 1;
  const { rule } = TROUBLES[trouble];

  const load = (next: Trouble, withRule: boolean) => {
    setTrouble(next);
    setRuled(withRule);
    setStep(0);
  };

  return (
    <Widget
      title="Follow one order through the service"
      about="Pick what goes wrong, then go through the messages one by one and watch the row in the job table."
      result={step === last ? `${good ? "✓" : "✕"} ${ending}` : `${time(steps[step].at)} after the click`}
      onReset={() => load("none", true)}
      tries={[
        "Go through the order with nothing going wrong. The web process is busy only twice, for a moment each time.",
        "Let the worker die, once with the rule and once without. Without it the table says “running” for ever, because the only one who could correct it is gone.",
        "Let the worker freeze and switch the rule off. Go to the end: the customer already has a plan, and then the table changes it.",
      ]}
    >
      <Choice label="What goes wrong?" value={trouble} options={NAMES} onChange={(next) => load(next, true)} />
      {rule && (
        <Checkbox checked={ruled} onChange={(on) => load(trouble, on)}>
          The service has the rule against it: <strong className="font-semibold">{rule}</strong>
        </Checkbox>
      )}
      <Steps
        step={step}
        last={last}
        onStep={setStep}
        explain={(i) => (
          <p className="print:min-h-0 sm:min-h-[2.5rem]">
            <span className="font-semibold">{steps[i].from === steps[i].to ? steps[i].from : `${steps[i].from} → ${steps[i].to}`}, {time(steps[i].at)}.</span> {steps[i].why}
          </p>
        )}
      />
      <AtStep step={step} last={last}>
        {(i) => (
          <div className="grid gap-5 md:grid-cols-[1.7fr_1fr] print:grid-cols-[1.7fr_1fr]">
            <div className="order-2 md:order-1 print:order-1"><Messages steps={steps} step={i} /></div>
            <div className="order-1 md:order-2 print:order-2"><Rows jobs={steps[i].jobs} now={steps[i].at} /></div>
          </div>
        )}
      </AtStep>
    </Widget>
  );
}

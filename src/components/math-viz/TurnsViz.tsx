"use client";

import React, { useState } from "react";
import { Choice, Slider } from "@/components/kit/Controls";
import { BLUE_FILL, ORANGE_FILL } from "@/components/kit/Plot";
import { Columns, Facts, Remark, Widget } from "@/components/kit/Widget";
import { fixed } from "@/lib/format";
import { CUSTOMERS, morning, plan, RULES, type TurnRule, waits } from "@/lib/or/turns";

const START = { rush: 12, minutes: 6, workers: 3, rule: "first" as TurnRule };
const ROW = 30;

export function TurnsViz() {
  const [{ rush, minutes, workers, rule }, set] = useState(START);
  const change = (part: Partial<typeof START>) => set({ rush, minutes, workers, rule, ...part });
  const shifts = plan(morning(rush, minutes), workers, rule);
  const wait = waits(shifts);
  const small = shifts.filter(({ customer }) => customer > 0);
  const mean = small.reduce((sum, job) => sum + job.starts - job.arrives, 0) / small.length;
  const end = Math.max(...shifts.map((job) => job.starts + job.minutes));
  const wide = 588 / Math.max(30, end);

  return (
    <Widget
      title="One customer sends everything at once"
      about="At eight o'clock, Apex sends many long jobs. Bo, Cy and Dee send two jobs of one minute each during the next half hour. Each row is a worker. Decide who comes next."
      result={`Small customers wait ${fixed(mean, 1)} min`}
      onReset={() => set(START)}
      tries={[
        "Compare the three rules. How long do Bo, Cy and Dee wait, and when is all of the work done?",
        "Buy more workers with the first rule. How many do you need until the small customers wait as little as with 3 workers and turns?",
        "Make the jobs of Apex 15 minutes long. Why do turns alone no longer help enough?",
      ]}
    >
      <div className="overflow-x-auto">
        <svg viewBox={`0 0 660 ${workers * ROW + 26}`} className="w-full min-w-[520px]" role="img" aria-label={`Schedule of ${shifts.length} jobs on ${workers} workers. All work is done after ${end} minutes.`}>
          {Array.from({ length: workers }, (_, w) => <text key={w} x={0} y={w * ROW + 19} className="fill-ink text-[11px]">worker {w + 1}</text>)}
          {shifts.map(({ customer, starts, worker, minutes: long }, i) => (
            <g key={i}>
              <rect x={55 + starts * wide} y={worker * ROW + 3} width={Math.max(3, long * wide - 1.5)} height={ROW - 6} className={customer ? ORANGE_FILL : `${BLUE_FILL} opacity-60`} />
              {long * wide > 14 && <text x={55 + (starts + long / 2) * wide} y={worker * ROW + 19} textAnchor="middle" className="fill-ink text-[11px] font-semibold">{CUSTOMERS[customer][0]}</text>}
            </g>
          ))}
          {Array.from({ length: Math.floor(Math.max(30, end) / 10) + 1 }, (_, i) => i * 10).filter((m, i, all) => all.length < 12 || i % 2 === 0).map((m) => <text key={m} x={55 + m * wide} y={workers * ROW + 18} textAnchor="middle" className="fill-muted text-[11px]">{m}</text>)}
        </svg>
      </div>
      <p className="text-xs text-muted">Minutes after eight. A, blue: Apex. Orange: B is Bo, C is Cy, D is Dee.</p>
      <Columns>
        <div className="space-y-3">
          <Choice label="Who is next?" value={rule} options={RULES} onChange={(value) => change({ rule: value })} />
          <Slider label="Workers" value={workers} min={1} max={8} onChange={(value) => change({ workers: value })} />
          <Slider label="Jobs of Apex" value={rush} min={2} max={20} onChange={(value) => change({ rush: value })} />
          <Slider label="Minutes for one job of Apex" value={minutes} min={1} max={15} onChange={(value) => change({ minutes: value })} />
        </div>
        <Facts items={[
          ...CUSTOMERS.map((name, c) => ({ label: `${name} waits`, value: `${fixed(wait[c].mean, 1)} min`, note: `at most ${fixed(wait[c].longest, 0)}` })),
          { label: "All work is done", value: `after ${end} min` },
        ]} />
      </Columns>
      <Remark>
        {rule === "first"
          ? "Everybody stands behind the jobs of Apex. The computers are used well, and the other customers are angry."
          : rule === "turns"
            ? "A small customer is next as soon as any worker gets free. But if all workers are in the middle of long jobs, that can still take a while."
            : workers === 1 ? "With one worker, none can be kept free. So this is the same as taking turns." : "Apex may use all workers but one. The others nearly always find a free worker. The price: when nobody else is there, this worker does nothing, and Apex is done later."}
      </Remark>
    </Widget>
  );
}

"use client";

import React, { useState } from "react";
import clsx from "clsx";
import { button, Presets, Slider } from "@/components/kit/Controls";
import { BLUE_FILL, ORANGE, ORANGE_FILL, Plot } from "@/components/kit/Plot";
import { Columns, Remark, Widget } from "@/components/kit/Widget";
import { fixed } from "@/lib/format";
import { ARRIVING, type Outcome, QUICK_EVERY, type Rush, rush } from "@/lib/service/rush";

const MONDAY: Rush = { orders: 12, solve: 90, processes: 4, patience: 60 };
const PRESETS: { label: string; setup: Partial<Rush> }[] = [
  { label: "Monday morning", setup: {} },
  { label: "Small models", setup: { solve: 2 } },
  { label: "One hard model", setup: { orders: 1, solve: 300 } },
  { label: "More processes", setup: { processes: 12 } },
  { label: "More patience", setup: { patience: 300 } },
];
const minutes = (seconds: number) => `${fixed(seconds / 60, 1)} min`;

function Picture({ outcome, processes, until, name }: { outcome: Outcome; processes: number; until: number; name: string }) {
  const lost = outcome.solves.filter(({ received }) => !received).length;
  const held = outcome.quick.filter(({ wait }) => wait > 1);
  return (
    <div>
      <p className="text-xs font-semibold text-ink">{name}</p>
      <Plot x={[0, until / 60]} y={[0, processes + 1]} names={["minutes", ""]} height={56 + 13 * processes} label={`${name}: ${outcome.solves.length} solves in ${processes} processes. ${lost} end after the customer has gone, and ${held.length} quick pages wait more than a second.`}>
        {(scale) => (
          <>
            {outcome.solves.map(({ process, from, to, received }, i) => (
              <rect
                key={i}
                x={scale.x(from / 60)}
                width={Math.max(1.5, scale.x(to / 60) - scale.x(from / 60) - 1.5)}
                y={scale.y(processes + 1 - process - 0.1)}
                height={scale.y(0) - scale.y(0.8)}
                rx={2}
                className={received ? BLUE_FILL : ORANGE_FILL}
              />
            ))}
            {held.map(({ at }) => <line key={at} x1={scale.x(at / 60)} x2={scale.x(at / 60)} y1={scale.y(0.15)} y2={scale.y(0.85)} strokeWidth={1.5} className={ORANGE} />)}
          </>
        )}
      </Plot>
    </div>
  );
}

export function RushViz() {
  const [setup, setSetup] = useState(MONDAY);
  const [seed, setSeed] = useState(1);
  const change = (part: Partial<Rush>) => setSetup({ ...setup, ...part });

  const inside = rush(setup, seed, "in the request");
  const queued = rush(setup, seed, "with a queue");
  const until = Math.max(ARRIVING, inside.end, queued.end);
  const received = ({ solves }: Outcome) => solves.filter((one) => one.received).length;
  const held = ({ quick }: Outcome) => quick.filter(({ wait }) => wait > 1).length;
  const longest = ({ quick }: Outcome) => Math.max(...quick.map(({ wait }) => wait));
  const wasted = inside.solves.filter((one) => !one.received).reduce((sum, { from, to }) => sum + to - from, 0);

  const rows: [string, (outcome: Outcome) => string][] = [
    ["Customers who receive a plan", (one) => `${received(one)} of ${setup.orders}`],
    ["Quick pages that wait over 1 s", (one) => `${held(one)} of ${one.quick.length}`],
    ["Longest wait of a quick page", (one) => `${fixed(longest(one), 0)} s`],
    ["Last plan ready after", (one) => minutes(one.end)],
  ];

  return (
    <Widget
      title="The same rush, solved in the request and behind a queue"
      about={`All orders arrive within ${ARRIVING / 60} minutes, and somebody opens a quick page every ${QUICK_EVERY} seconds. Both halves get exactly the same orders.`}
      result={`${received(inside)} against ${received(queued)} plans received`}
      onReset={() => {
        setSetup(MONDAY);
        setSeed(1);
      }}
      tries={[
        "Load “Small models”. When every solve takes a second or two, solving in the request works, and a queue is only extra parts.",
        "Load “More patience”. More customers get their plan, but the quick pages wait exactly as long as before.",
        "Compare the last row of the table. The queue does not finish earlier: it adds no computing power, it only decides who has to wait.",
      ]}
    >
      <Columns>
        <div className="space-y-2">
          <Picture outcome={inside} processes={setup.processes} until={until} name="Solved in the request, by the web processes" />
          <Picture outcome={queued} processes={setup.processes} until={until} name="Behind a queue, by as many workers" />
          <p className="text-[11px] text-muted">
            One line per process. <span className={clsx("inline-block h-2 w-3 rounded-sm bg-[#257de0] dark:bg-[#338ced]")} /> the customer receives the plan, <span className="inline-block h-2 w-3 rounded-sm bg-[#f47230] dark:bg-[#e76624]" /> the connection was closed before the end. Upright strokes at the bottom: a quick page that waits more than a second.
          </p>
        </div>
        <div className="space-y-3">
          <Presets items={PRESETS} onPick={({ setup: part }) => setSetup({ ...MONDAY, ...part })} />
          <Slider label="Orders in the rush" value={setup.orders} min={1} max={40} onChange={(orders) => change({ orders })} />
          <Slider label="Average solve" value={setup.solve} shown={`${setup.solve} s`} min={1} max={300} onChange={(solve) => change({ solve })} />
          <Slider label="Web processes above, workers below" value={setup.processes} min={1} max={12} onChange={(processes) => change({ processes })} />
          <Slider label="Connection is closed after" value={setup.patience} shown={`${setup.patience} s`} min={10} max={600} step={10} onChange={(patience) => change({ patience })} />
          <button type="button" onClick={() => setSeed(seed + 1)} className={clsx(button, "print:hidden")}>Another Monday</button>
        </div>
      </Columns>
      <table className="w-full border-collapse text-xs text-ink">
        <thead>
          <tr className="border-b border-[var(--border-color)]">
            {["", "In the request", "Queue"].map((head, i) => (
              <th key={i} scope="col" className={clsx("px-1.5 py-1.5 align-bottom sm:px-2.5", i > 0 && "text-right")}>{head || <span className="sr-only">Measure</span>}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map(([name, value]) => (
            <tr key={name} className="border-b border-hairline">
              <th scope="row" className="px-1.5 py-1.5 text-left font-normal sm:px-2.5">{name}</th>
              {[inside, queued].map((one, i) => <td key={i} className="px-1.5 py-1.5 text-right font-mono font-semibold sm:px-2.5">{value(one)}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
      <Remark>
        {wasted > 0
          ? `In the request, the processes compute for ${minutes(wasted)} on plans that nobody receives. A closed connection does not stop a solve.`
          : held(inside) > 0
            ? "Every plan arrives, but the rest of the site stands still while they are computed."
            : "Here both ways work. The solves are short or few enough that nobody notices them."}
      </Remark>
    </Widget>
  );
}

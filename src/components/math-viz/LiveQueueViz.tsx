"use client";

import React, { useEffect, useReducer, useState } from "react";
import clsx from "clsx";
import { button, Choice, Presets, Slider } from "@/components/kit/Controls";
import { BLUE, BLUE_FILL, Inside, Key, ORANGE, ORANGE_FILL, Plot, type Position } from "@/components/kit/Plot";
import { Columns, Remark, Widget } from "@/components/kit/Widget";
import { fixed } from "@/lib/format";
import { longRun, type Queue, RunningQueue, type Spread } from "@/lib/or/queue";

type Exit = "none" | "room" | "patience";

interface Setup {
  /** Arrivals per hour, minutes of service, minutes of patience */
  arrivals: number;
  minutes: number;
  servers: number;
  exit: Exit;
  room: number;
  patience: number;
  arrive: Spread;
  serve: Spread;
}

const DESK: Setup = { arrivals: 18, minutes: 3, servers: 1, exit: "none", room: 5, patience: 5, arrive: "random", serve: "random" };
const PRESETS: { label: string; setup: Partial<Setup> }[] = [
  { label: "One nurse", setup: {} },
  { label: "Two nurses", setup: { servers: 2 } },
  { label: "Five places", setup: { exit: "room" } },
  { label: "Phone line", setup: { arrivals: 60, minutes: 4, servers: 4, exit: "patience" } },
  { label: "Too many patients", setup: { arrivals: 21 } },
  { label: "Always 3 minutes", setup: { serve: "even" } },
  { label: "A patient every 4 minutes", setup: { arrivals: 15, arrive: "even", serve: "even" } },
];
/** Hours that pass at once when a setup is loaded, and per second while it runs */
const OPENING = 8;
const SPEED = 0.4;
/** Hours in the upper picture */
const WINDOW = 3;

const queueOf = ({ arrivals, minutes, servers, exit, room, patience }: Setup): Queue => ({
  arrivals,
  service: 60 / minutes,
  servers,
  room: exit === "room" ? Math.max(room, servers) : undefined,
  givesUp: exit === "patience" ? 60 / patience : undefined,
});

function open(setup: Setup, seed: number) {
  const run = new RunningQueue(queueOf(setup), seed, { arrivals: setup.arrive, service: setup.serve });
  run.advance(OPENING);
  return run;
}

export function LiveQueueViz() {
  const [setup, setSetup] = useState(DESK);
  const [seed, setSeed] = useState(4);
  const [run, setRun] = useState(() => open(DESK, 4));
  const [running, setRunning] = useState(false);
  const [, redraw] = useReducer((count: number) => count + 1, 0);

  const load = (next: Setup, nextSeed = seed) => {
    setSetup(next);
    setSeed(nextSeed);
    setRun(open(next, nextSeed));
  };
  const change = (part: Partial<Setup>) => load({ ...setup, ...part });
  const pass = (hours: number) => {
    run.advance(run.counts.time + hours);
    redraw();
  };

  useEffect(() => {
    if (!running) return;
    let last = performance.now();
    let frame = requestAnimationFrame(function tick(now) {
      run.advance(run.counts.time + (Math.min(now - last, 200) / 1000) * SPEED);
      last = now;
      redraw();
      frame = requestAnimationFrame(tick);
    });
    return () => cancelAnimationFrame(frame);
  }, [running, run]);

  const queue = queueOf(setup);
  const { counts, trail } = run;
  const expected = longRun(queue);
  const fits = setup.arrive === "random" && setup.serve === "random";
  const share = counts.timeWith.map((time) => time / counts.time);
  const sum = (values: number[]) => values.reduce((total, value) => total + value, 0);
  const allBusy = (fractions: number[]) => sum(fractions.slice(setup.servers));

  // The upper picture: the last hours
  const from = Math.max(0, counts.time - WINDOW);
  const shown: Position[] = [];
  trail.forEach(({ time, present }, i) => {
    const to = trail[i + 1]?.time ?? counts.time;
    if (to >= from) shown.push([Math.max(time, from), present], [to, present]);
  });
  const highest = Math.max(6, ...shown.map(([, present]) => present + 1));

  // The lower picture: how often each number is present
  const states = Math.min(30, Math.max(8, share.findLastIndex((one) => one > 0.004) + 1, expected ? expected.present.findLastIndex((one) => one > 0.004) + 1 : 0));
  const tallest = Math.max(0.1, ...share.slice(0, states + 1), ...(expected?.present.slice(0, states + 1) ?? []));

  const percent = (value: number) => `${fixed(100 * value, 1)}%`;
  const minutes = (hours: number) => `${fixed(60 * hours, 2)} min`;
  const rows: [name: string, soFar: string, formula: string | undefined][] = [
    ["Present on average, L", fixed(sum(share.map((one, n) => n * one)), 2), expected ? fixed(expected.inSystem, 2) : undefined],
    ["Average wait", counts.waited > 0 ? minutes(counts.waitingTime / counts.waited) : "–", expected ? minutes(expected.wait) : undefined],
    ["Time when all are busy", percent(allBusy(share)), expected ? percent(allBusy(expected.present)) : undefined],
    ["Arrivals who find all busy", counts.arrived > 0 ? percent(counts.foundBusy / counts.arrived) : "–", expected ? percent(allBusy(expected.present)) : undefined],
  ];
  if (setup.exit === "room") rows.push(["Turned away", percent(counts.turnedAway / Math.max(counts.arrived, 1)), expected ? percent(expected.turnedAway) : undefined]);
  if (setup.exit === "patience") rows.push(["Give up waiting", percent(counts.gaveUp / Math.max(counts.arrived, 1)), expected ? percent(expected.gaveUp) : undefined]);
  const days = counts.time / 24;

  return (
    <Widget
      title="A queue beside its formula"
      about="Patients arrive, wait and leave, one event at a time. The orange dots are what the formula says about the long run."
      result={days < 3 ? `${fixed(counts.time, 1)} hours` : `${Math.round(days)} days`}
      onReset={() => {
        setRunning(false);
        load(DESK, 4);
      }}
      tries={[
        "Let 1 day pass a few times and watch how far the bars stay from the dots. Then let 100 days pass.",
        "Load “Too many patients”. There is no formula to compare with, because the line never stops growing.",
        "Load “A patient every 4 minutes”. The nurse is busy three quarters of the time, and yet nobody who arrives finds the nurse busy. Arrivals see the average only if they come at random.",
      ]}
    >
      <Columns>
        <div className="space-y-1">
          <Plot x={[from, from + WINDOW]} y={[0, highest]} names={["hours", "patients present"]} height={150} label={`The number of patients present in the last ${WINDOW} hours. Now it is ${run.present}.`}>
            {(scale) => (
              <Inside scale={scale}>
                <line x1={scale.x(from)} x2={scale.x(from + WINDOW)} y1={scale.y(setup.servers)} y2={scale.y(setup.servers)} className="stroke-ink [stroke-dasharray:4_4]" />
                <polyline points={scale.points(shown)} strokeWidth={2} className={`fill-none ${BLUE}`} />
              </Inside>
            )}
          </Plot>
          <Plot x={[-0.5, states + 0.5]} y={[0, tallest * 1.1]} names={["patients present", "fraction of time"]} height={190} label="How large a part of the time each number of patients is present, so far and by the formula.">
            {(scale) => (
              <>
                {share.slice(0, states + 1).map((one, n) => (
                  <rect key={n} x={scale.x(n - 0.38)} width={scale.x(n + 0.38) - scale.x(n - 0.38)} y={scale.y(one)} height={scale.y(0) - scale.y(one)} className={clsx(BLUE_FILL, "opacity-70")} />
                ))}
                {expected?.present.slice(0, states + 1).map((one, n) => <circle key={n} cx={scale.x(n)} cy={scale.y(one)} r={3.5} className={clsx(ORANGE_FILL, "stroke-surface")} />)}
                <Key scale={scale} at={[states * 0.6, tallest]} lines={[{ name: "so far", className: BLUE }, ...(expected ? [{ name: fits ? "long run" : "for random times", className: ORANGE }] : [])]} />
              </>
            )}
          </Plot>
          <p className="text-center text-[11px] text-muted">Dashed line: above it, somebody is waiting.</p>
        </div>
        <div className="space-y-3">
          <div className="flex flex-wrap gap-1.5 print:hidden">
            <button type="button" onClick={() => setRunning(!running)} className={clsx(button, "!border-[var(--border-color)] !bg-[#5eead4] !text-slate-950")}>{running ? "Pause" : "Run"}</button>
            <button type="button" onClick={() => pass(24)} className={button}>Let 1 day pass</button>
            <button type="button" onClick={() => pass(2400)} className={button}>Let 100 days pass</button>
            <button type="button" onClick={() => load(setup, seed + 1)} className={button}>Other luck</button>
          </div>
          <Presets items={PRESETS} onPick={({ setup: part }) => load({ ...DESK, ...part })} />
          <Slider label="Patients per hour, λ" value={setup.arrivals} min={1} max={80} onChange={(arrivals) => change({ arrivals })} />
          <Slider label="Average service time, 1/μ" value={setup.minutes} shown={`${setup.minutes} min`} min={1} max={15} onChange={(value) => change({ minutes: value })} />
          <Slider label="Servers, c" value={setup.servers} min={1} max={8} onChange={(servers) => change({ servers })} />
          <Choice label="Who leaves without service?" value={setup.exit} options={{ none: "Nobody", room: "Who finds no room", patience: "Who gives up" }} onChange={(exit) => change({ exit })} />
          {setup.exit === "room" && <Slider label="Places, with those being served" value={Math.max(setup.room, setup.servers)} min={setup.servers} max={20} onChange={(room) => change({ room })} />}
          {setup.exit === "patience" && <Slider label="Average patience" value={setup.patience} shown={`${setup.patience} min`} min={1} max={30} onChange={(patience) => change({ patience })} />}
        </div>
      </Columns>
      <div className="grid gap-3 sm:grid-cols-2">
        <Choice label="Patients arrive" value={setup.arrive} options={{ random: "At random", even: "At even gaps", erratic: "In bursts" }} onChange={(arrive) => change({ arrive })} />
        <Choice label="Service takes" value={setup.serve} options={{ random: "A random time", even: "Always the same", erratic: "Sometimes very long" }} onChange={(serve) => change({ serve })} />
      </div>
      <table className="w-full border-collapse text-xs text-ink">
        <thead>
          <tr className="border-b border-[var(--border-color)]">
            {["", "So far", fits ? "Long run" : "If times were random"].map((head, i) => (
              <th key={i} scope="col" className={clsx("px-1.5 py-1.5 align-bottom sm:px-2.5", i > 0 && "text-right")}>{head || <span className="sr-only">Measure</span>}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map(([name, soFar, formula]) => (
            <tr key={name} className="border-b border-hairline">
              <th scope="row" className="px-1.5 py-1.5 text-left font-normal sm:px-2.5">{name}</th>
              <td className="px-1.5 py-1.5 text-right font-mono font-semibold sm:px-2.5">{soFar}</td>
              <td className="px-1.5 py-1.5 text-right font-mono sm:px-2.5">{formula ?? <span className="font-sans text-muted">none</span>}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <Remark>
        {!expected
          ? `At ${setup.arrivals} arrivals an hour, ${setup.servers === 1 ? "one server" : `${setup.servers} servers`} can treat only ${fixed(queue.servers * queue.service, 1)}. The line has no long run. It grows without limit.`
          : !fits
            ? "The formula assumes random times. These are not, so the run settles somewhere else, however long you wait."
            : days < 30
              ? "This is still a short time. The averages move toward the formula slowly, and more slowly the busier the servers are."
              : "After a long time the averages come close to the formula. The start, when nobody was there, no longer matters."}
      </Remark>
    </Widget>
  );
}

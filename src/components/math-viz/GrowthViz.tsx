"use client";

import React, { useState } from "react";
import clsx from "clsx";
import { Choice, Slider } from "@/components/kit/Controls";
import { BLUE, DASHED_INK, Dot, Inside, Note, Plot } from "@/components/kit/Plot";
import { Columns, Facts, Remark, Widget } from "@/components/kit/Widget";

/** log10 of the number of possibilities */
const KINDS = {
  choose: { name: "Yes or no for each", of: (n: number) => n * Math.log10(2), things: "things" },
  amounts: { name: "0 to 100 of each", of: (n: number) => n * Math.log10(101), things: "products" },
  trips: { name: "Round trips", of: (n: number) => (n < 4 ? 0 : logFactorial(n - 1) - Math.log10(2)), things: "places" },
} as const;
const SPEEDS = { "9": "a billion a second", "12": "a thousand times faster", "15": "a million times faster" } as const;
const YEAR = Math.log10(365.25 * 24 * 3600);
const TOP = 32;

function logFactorial(n: number) {
  let sum = 0;
  for (let i = 2; i <= n; i++) sum += Math.log10(i);
  return sum;
}

/** 3.2 million, or 1.3 · 10^30 in words */
function big(log: number): string {
  if (log < 6) return Math.round(10 ** log).toLocaleString("en-US");
  const names = ["million", "billion", "trillion"];
  const step = Math.min(Math.floor(log / 3) - 2, 2);
  if (log < 15) return `${Number((10 ** (log - 6 - 3 * step)).toPrecision(3))} ${names[step]}`;
  return `a number with ${Math.floor(log) + 1} digits`;
}

function time(log: number): string {
  if (log < 0) return "less than a second";
  const units: [string, number][] = [["second", 1], ["minute", 60], ["hour", 3600], ["day", 86400], ["year", 365.25 * 86400]];
  const [name, seconds] = [...units].reverse().find(([, seconds]) => log >= Math.log10(seconds))!;
  const left = log - Math.log10(seconds);
  return left < 3 ? `${Number((10 ** left).toPrecision(2))} ${name}s` : `${big(left)} ${name}s`;
}

/** How the number of plans grows, and how little a faster computer helps. */
export function GrowthViz() {
  const [kind, setKind] = useState<keyof typeof KINDS>("choose");
  const [n, setN] = useState(10);
  const [speed, setSpeed] = useState<keyof typeof SPEEDS>("9");
  const { of, things } = KINDS[kind];
  const log = of(n);
  const inYear = Number(speed) + YEAR;
  const largest = Array.from({ length: 200 }, (_, i) => i + 1).filter((i) => of(i) <= inYear).pop()!;

  return (
    <Widget
      title="How many plans are there?"
      about="Choose the kind of decision and its size, and see how long it takes to try everything."
      result={time(log - Number(speed))}
      onReset={() => { setKind("choose"); setN(10); setSpeed("9"); }}
      tries={[
        "Yes or no for 10 things gives 1,024 plans. Go to 20, 30 and 40. Each step of 10 multiplies the number by about a thousand.",
        "Set 60 things and make the computer a thousand times faster. See how much larger the problem may become.",
        "Round trips are worse. Compare 10 places with 20.",
      ]}
    >
      <Columns>
        <Plot x={[0, 60]} y={[0, TOP]} names={[things, "digits"]} label={`${n} ${things} give ${big(log)} plans.`} height={300}>
          {(scale) => (
            <>
              <Inside scale={scale}>
                <polyline points={scale.points(Array.from({ length: 60 }, (_, i) => [i + 1, of(i + 1)]))} strokeWidth={2} className={clsx("fill-none", BLUE)} />
                <polyline points={scale.points([[0, inYear], [60, inYear]])} strokeWidth={1.5} className={clsx("fill-none", DASHED_INK)} />
              </Inside>
              <Note scale={scale} at={[59, inYear + 0.7]} anchor="end">one year of trying</Note>
              {log <= TOP && <Dot scale={scale} at={[n, log]} label={`${n}`} />}
            </>
          )}
        </Plot>
        <div className="space-y-3">
          <Choice label="The decision" value={kind} options={{ choose: KINDS.choose.name, amounts: KINDS.amounts.name, trips: KINDS.trips.name }} onChange={setKind} />
          <Slider label={`Number of ${things}`} value={n} min={2} max={60} onChange={setN} />
          <Choice label="The computer tries" value={speed} options={SPEEDS} onChange={setSpeed} />
        </div>
      </Columns>
      <Facts
        items={[
          { label: "Possible plans", value: big(log) },
          { label: "Time to try all", value: time(log - Number(speed)) },
          { label: "Largest size in one year", value: `${largest} ${things}` },
        ]}
      />
      <Remark>The picture counts digits, so a straight line means that every further thing multiplies the number of plans by the same factor.</Remark>
    </Widget>
  );
}

"use client";

import React, { useMemo, useState } from "react";
import clsx from "clsx";
import { Choice } from "@/components/kit/Controls";
import { type Preset, ProblemEditor } from "@/components/kit/ProblemEditor";
import { BLUE_FILL, ORANGE_FILL } from "@/components/kit/Plot";
import { AtStep, Steps } from "@/components/kit/Steps";
import { Columns, Facts, Widget } from "@/components/kit/Widget";
import { eliminate, entriesOf, fewestFirst, type Pattern } from "@/lib/or/elimination";

const draw = (n: number, has: (i: number, j: number) => boolean) =>
  Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => (i === j || has(i, j) ? "x" : ".")).join("")).join("; ");

/** Neighbors on a grid of three rows and four columns */
const near = (i: number, j: number) => {
  const [across, down] = [Math.abs((i % 4) - (j % 4)), Math.abs(Math.floor(i / 4) - Math.floor(j / 4))];
  return across + down === 1;
};

const PRESETS: Preset[] = [
  { label: "One full row and column", text: draw(8, (i, j) => i === 0 || j === 0) },
  { label: "Neighbors in a chain", text: draw(8, (i, j) => Math.abs(i - j) === 1) },
  { label: "Neighbors on a map", text: draw(12, near) },
  { label: "The full row in the middle", text: draw(9, (i, j) => i === 4 || j === 4) },
];

const ORDERS = { given: "First to last", back: "Last to first", fewest: "Fewest entries first" };
const HELP = "One line per row, x for an entry and . for zero. The diagonal always has entries, because we divide by it.";
const [LEAST, MOST] = [2, 14];

function read(text: string): Pattern | string {
  const rows = text.trim().split(/\s*\n\s*/);
  const n = rows.length;
  if (n < LEAST || n > MOST) return `Use ${LEAST} to ${MOST} rows. Yours has ${n}.`;
  const wrong = rows.findIndex((row) => row.length !== n || /[^x.]/i.test(row));
  if (wrong >= 0) return `Row ${wrong + 1} should have ${n} signs, each x or a dot, because the matrix must be square.`;
  return rows.map((row, i) => [...row].map((sign, j) => i === j || sign !== "."));
}

const START = PRESETS[0].text.split("; ").join("\n");

/** Eliminates a sparse matrix in an order that the reader chooses, and shows the entries that appear. */
export function FillInViz() {
  const [state, setState] = useState(() => ({ text: START, pattern: read(START) as Pattern, error: null as string | null }));
  const [rule, setRule] = useState<keyof typeof ORDERS>("given");
  const [step, setStep] = useState(0);
  const { text, pattern, error } = state;
  const n = pattern.length;

  const all = useMemo(() => {
    const given = [...pattern.keys()];
    const orders = { given, back: [...given].reverse(), fewest: fewestFirst(pattern) };
    return Object.fromEntries(Object.entries(orders).map(([key, order]) => [key, eliminate(pattern, order)])) as Record<keyof typeof ORDERS, ReturnType<typeof eliminate>>;
  }, [pattern]);
  const { order, fill } = all[rule];
  // The last row and column have nothing left to eliminate
  const last = n - 1;
  const at = Math.min(step, last);
  const entries = entriesOf(pattern);
  const total = (key: keyof typeof ORDERS) => entries + all[key].fill.flat().length;

  const edit = (to: string) => {
    const next = read(to);
    setState((old) => (typeof next === "string" ? { ...old, text: to, error: next } : { text: to, pattern: next, error: null }));
    setStep(0);
  };
  const size = 300 / n;

  return (
    <Widget
      title="Which one goes first?"
      about="Blue squares are the entries of the matrix. Orange squares are zeros that became entries during the elimination, and each of them costs memory and time in every later step."
      result={`${entries} entries become ${total(rule)}`}
      onReset={() => { edit(START); setRule("given"); }}
      tries={[
        "Press End. Eliminating the full row first fills the whole matrix.",
        "Choose “Last to first” for the same matrix. Nothing is added, and the numbers are the same ones.",
        "Choose “The full row in the middle”. Now both simple orders add entries, and “Fewest entries first” adds none.",
        "Choose “Neighbors on a map”. No order avoids new entries here. The best order there is ends with 64, and “Fewest entries first” finds one.",
        "Change a dot to an x in your matrix and see what one more entry can cost.",
      ]}
    >
      <Choice label="Eliminate" value={rule} options={ORDERS} onChange={(value) => { setRule(value); setStep(0); }} />
      <Columns>
        <AtStep step={at} last={last}>
          {(step) => {
            const added = new Map(fill.slice(0, step).flatMap((places, k) => places.map(([i, j]) => [`${i} ${j}`, k] as const)));
            return (
              <svg viewBox="-14 -14 318 318" role="img" aria-label={`The matrix after ${step} of ${n} rows and columns, with ${added.size} new entries.`} className="mx-auto block w-full max-w-[340px]">
                {order.map((i, row) => order.map((j, column) => {
                  const isNew = added.has(`${i} ${j}`);
                  const done = row < step || column < step;
                  return (
                    <rect
                      key={`${i} ${j}`}
                      x={column * size + 1}
                      y={row * size + 1}
                      width={size - 2}
                      height={size - 2}
                      rx={2}
                      className={clsx(isNew ? ORANGE_FILL : pattern[i][j] ? BLUE_FILL : "fill-[var(--bg-subtle)]", done && "opacity-40")}
                    />
                  );
                }))}
                {order.map((i, k) => (
                  <g key={i} className="fill-muted font-mono text-[9px]" aria-hidden="true">
                    <text x={k * size + size / 2} y={-4} textAnchor="middle">{i + 1}</text>
                    <text x={-4} y={k * size + size / 2 + 3} textAnchor="end">{i + 1}</text>
                  </g>
                ))}
                {step < n && <rect x={step * size} y={step * size} width={size} height={size} rx={2} strokeWidth={2} className="fill-none stroke-ink" />}
              </svg>
            );
          }}
        </AtStep>
        <Facts items={(Object.keys(ORDERS) as (keyof typeof ORDERS)[]).map((key) => ({ label: ORDERS[key], value: `${total(key)} entries`, note: `${total(key) - entries} of them new` }))} />
      </Columns>
      <Steps
        step={at}
        last={last}
        onStep={setStep}
        explain={(step) => {
          if (step === 0) return <p>The matrix, with rows and columns in the order of the elimination. The outlined entry is the one we divide by next.</p>;
          const p = order[step - 1] + 1;
          const count = fill[step - 1].length;
          return <p>A multiple of row {p} was subtracted from every later row with an entry in column {p}. {count === 0 ? "No new entry appeared." : `That put ${count} new ${count === 1 ? "entry" : "entries"} where a zero was.`}</p>;
        }}
      />
      <ProblemEditor title="Your matrix" text={text} error={error} help={HELP} presets={PRESETS} onEdit={edit} />
    </Widget>
  );
}

"use client";

import React, { useState } from "react";
import clsx from "clsx";
import { button, Choice, Slider } from "@/components/kit/Controls";
import { Columns, Remark, Widget } from "@/components/kit/Widget";

type Row = [a: number, b: number, c: number];
type Relation = "<=" | ">=" | "=";
interface Limit { factors: Row; relation: Relation; rhs: number }
interface Rule { says: string; holds: (...row: Row) => boolean; answer: Limit | null; note?: string }

const RULES: Record<string, Rule> = {
  needs: { says: "If B, then A", holds: (a, b) => !b || !!a, answer: { factors: [-1, 1, 0], relation: "<=", rhs: 0 } },
  not: { says: "Not both A and B", holds: (a, b) => !(a && b), answer: { factors: [1, 1, 0], relation: "<=", rhs: 1 } },
  one: { says: "At least one", holds: (a, b, c) => a + b + c >= 1, answer: { factors: [1, 1, 1], relation: ">=", rhs: 1 } },
  two: { says: "Exactly two", holds: (a, b, c) => a + b + c === 2, answer: { factors: [1, 1, 1], relation: "=", rhs: 2 } },
  both: { says: "If A and B, then C", holds: (a, b, c) => !(a && b) || !!c, answer: { factors: [1, 1, -1], relation: "<=", rhs: 1 } },
  either: { says: "If A or B, then C", holds: (a, b, c) => !(a || b) || !!c, answer: { factors: [1, 1, -2], relation: "<=", rhs: 0 }, note: "It is right for whole numbers. The two limits A ≤ C and B ≤ C say the same and are tighter, because this one lets A = 1, B = 0 and C = 0.5 pass." },
  choice: { says: "If A, then B or C", holds: (a, b, c) => !a || !!(b || c), answer: { factors: [1, -1, -1], relation: "<=", rhs: 0 } },
  even: { says: "An even number of them", holds: (a, b, c) => (a + b + c) % 2 === 0, answer: null },
};
const START: Limit = { factors: [1, 1, 0], relation: "<=", rhs: 1 };
const ROWS = Array.from({ length: 8 }, (_, i): Row => [(i >> 2) & 1, (i >> 1) & 1, i & 1]);
const NAMES = ["A", "B", "C"];

const total = (factors: Row, row: Row) => factors.reduce((sum, f, i) => sum + f * row[i], 0);
const passes = ({ factors, relation, rhs }: Limit, row: Row) => {
  const left = total(factors, row);
  return relation === "<=" ? left <= rhs : relation === ">=" ? left >= rhs : left === rhs;
};
const signed = (n: number) => String(n).replace("-", "−");
function write({ factors, relation, rhs }: Limit) {
  const terms = factors.flatMap((f, i) => (f ? [{ f, name: NAMES[i] }] : []));
  const left = terms.map(({ f, name }, i) => `${f < 0 ? (i ? " − " : "−") : i ? " + " : ""}${Math.abs(f) === 1 ? "" : Math.abs(f)}${name}`).join("") || "0";
  return `${left} ${{ "<=": "≤", ">=": "≥", "=": "=" }[relation]} ${signed(rhs)}`;
}

/** The reader writes a limit for a rule, and every row of the truth table checks it. */
export function LogicViz() {
  const [key, setKey] = useState<string>("needs");
  const [limit, setLimit] = useState<Limit>(START);
  const rule = RULES[key];
  const wrong = ROWS.filter((row) => rule.holds(...row) !== passes(limit, row));
  const lets = wrong.filter((row) => !rule.holds(...row)).length;

  return (
    <Widget
      title="Write the rule as a limit"
      about="A, B and C are 0 or 1. Change the numbers of the limit until it allows exactly what the rule allows, in all eight rows."
      result={wrong.length ? `${wrong.length} of 8 rows wrong` : "all 8 rows right"}
      onReset={() => { setKey("needs"); setLimit(START); }}
      tries={[
        "Start with “If B, then A”. Which single row does the rule forbid? Choose the numbers so that only this row breaks the limit.",
        "“If A and B, then C” also forbids just one row.",
        "“An even number of them” cannot be written as one limit. Try to get as close as you can.",
      ]}
    >
      <Choice label="Rule" value={key} options={Object.fromEntries(Object.entries(RULES).map(([name, { says }]) => [name, says]))} onChange={setKey} />
      <Columns>
        <table className="w-full text-center font-mono text-xs text-ink">
          <thead>
            <tr className="border-b border-hairline text-[11px] text-muted">
              {NAMES.map((name) => <th key={name} scope="col" className="py-1">{name}</th>)}
              <th scope="col">rule</th><th scope="col">left side</th><th scope="col">limit</th>
            </tr>
          </thead>
          <tbody>
            {ROWS.map((row) => {
              const [should, does] = [rule.holds(...row), passes(limit, row)];
              return (
                <tr key={row.join("")} className={clsx("border-b border-hairline", should !== does && "font-bold")}>
                  {row.map((n, i) => <td key={i} className="py-1">{n}</td>)}
                  <td>{should ? "allows" : "forbids"}</td>
                  <td>{signed(total(limit.factors, row))}</td>
                  <td>{does ? "allows" : "forbids"} {should === does ? "✓" : "✕"}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
        <div className="space-y-2">
          <p className="font-mono text-sm font-bold text-ink">{write(limit)}</p>
          {NAMES.map((name, i) => (
            <Slider key={name} label={`Number before ${name}`} value={limit.factors[i]} shown={signed(limit.factors[i])} min={-3} max={3}
              onChange={(n) => setLimit({ ...limit, factors: limit.factors.map((old, at) => (at === i ? n : old)) as Row })} />
          ))}
          <Choice label="Sign" value={limit.relation} options={{ "<=": "≤", ">=": "≥", "=": "=" }} onChange={(relation) => setLimit({ ...limit, relation })} />
          <Slider label="Right side" value={limit.rhs} shown={signed(limit.rhs)} min={-3} max={3} onChange={(rhs) => setLimit({ ...limit, rhs })} />
          {rule.answer && <button type="button" className={clsx(button, "print:hidden")} onClick={() => setLimit(rule.answer!)}>Show an answer</button>}
        </div>
      </Columns>
      <Remark>
        {wrong.length === 0
          ? `This limit says exactly “${rule.says}”.${rule.note ? ` ${rule.note}` : ""}`
          : `${lets ? `It lets ${lets} forbidden ${lets === 1 ? "row" : "rows"} pass. ` : ""}${wrong.length > lets ? `It forbids ${wrong.length - lets} allowed ${wrong.length - lets === 1 ? "row" : "rows"}. ` : ""}${rule.answer ? "" : "One limit cannot do it: the four forbidden rows need one limit each."}`}
      </Remark>
    </Widget>
  );
}

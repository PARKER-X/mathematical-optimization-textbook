"use client";

import React, { useMemo, useState } from "react";
import clsx from "clsx";
import { button, Choice } from "@/components/kit/Controls";
import { Columns, Facts, Remark, Widget } from "@/components/kit/Widget";
import { type ClassicModel, facilities, knapsack, lotSizing, sets, solveClassic } from "@/lib/or/classic-models";

const MODELS: Record<string, { name: string; asks: string; model: ClassicModel; note: string }> = {
  knapsack: {
    name: "Knapsack",
    asks: "What do we load, if the truck has room for 50?",
    model: knapsack([["Tents", 60, 10], ["Stoves", 100, 20], ["Boat", 120, 30], ["Radios", 40, 13], ["Lamps", 30, 8], ["Books", 20, 8]], 50),
    note: "The bound fills the last bit of room with a part of the boat.",
  },
  cover: {
    name: "Covering",
    asks: "Which stations do we build, so that each district A to F has at least one?",
    model: sets("cover", [["Hill", 10, "AB"], ["Harbor", 14, "BCD"], ["Mill", 10, "ADE"], ["Square", 13, "ACE"], ["Bridge", 8, "BE"], ["Park", 11, "CDF"], ["School", 9, "AF"]], [..."ABCDEF"]),
    note: "The bound builds parts of stations, and it is far below the truth. Covering problems often have such a gap.",
  },
  pack: {
    name: "Packing",
    asks: "Which bookings do we accept for one hall, with at most one in each of the hours 1 to 8?",
    model: sets("pack", [["Choir", 50, "123"], ["Yoga", 40, "34"], ["Lecture", 70, "456"], ["Chess", 35, "12"], ["Party", 90, "5678"], ["Repair", 30, "78"], ["Course", 45, "67"]], [..."12345678"]),
    note: "Here the bound is exact. That is always so if every booking takes hours in a row.",
  },
  facility: {
    name: "Facility location",
    asks: "Which shops do we rent? Each customer is served from the cheapest one.",
    model: facilities([["North", 30, [10, 25, 40, 55, 60]], ["Center", 45, [25, 10, 15, 30, 35]], ["East", 30, [60, 45, 20, 10, 25]], ["South", 30, [50, 30, 35, 25, 10]]], ["Ann", "Bob", "Cem", "Dee", "Eli"]),
    note: "The bound is exact here, because the model has one limit for each pair of a shop and a customer.",
  },
  lots: {
    name: "Lot sizing",
    asks: "In which weeks do we set up the machine for 80 USD? Keeping one unit for a week costs 1 USD.",
    model: lotSizing([20, 60, 10, 50, 70, 15], 80, 1),
    note: "The bound is exact, and for this form of the model it always is.",
  },
};

/** The reader makes a plan for a small instance of each classic model and compares it with the best plan and the bound. */
export function ClassicModelsViz() {
  const [key, setKey] = useState("knapsack");
  const { name, asks, model, note } = MODELS[key];
  const [on, setOn] = useState<boolean[]>([]);
  const [shown, setShown] = useState(false);
  const best = useMemo(() => solveClassic(model), [model]);
  const { value, needs } = model.evaluate(model.switches.map((_, i) => !!on[i]));
  const allowed = needs.every(({ ok }) => ok);
  const found = allowed && value === best.value;
  const pick = (next: string) => { setKey(next); setOn([]); setShown(false); };

  return (
    <Widget
      title="Five models to try"
      about="Click to choose. The right side checks what the plan must take care of."
      result={found ? "best plan found" : allowed ? `${model.goal === "max" ? "worth" : "costs"} ${value}` : "not allowed yet"}
      onReset={() => pick("knapsack")}
      tries={[
        "Knapsack: take what is worth most for its size first. Then look for something better.",
        "Covering: try to find the best plan. Then compare it with the bound.",
        "Lot sizing: set up in every week, and then only in the first one. The best plan lies between.",
      ]}
    >
      <Choice label="Model" value={key} options={Object.fromEntries(Object.entries(MODELS).map(([id, one]) => [id, one.name]))} onChange={pick} />
      <p className="text-sm font-semibold text-ink">{asks}</p>
      <Columns>
        <div className="grid grid-cols-2 gap-2">
          {model.switches.map((one, i) => (
            <button key={one.name} type="button" aria-pressed={!!on[i]} onClick={() => setOn(model.switches.map((_, j) => (j === i ? !on[j] : !!on[j])))}
              className={clsx("rounded border-2 p-2 text-left text-xs text-ink", on[i] ? "border-[var(--border-color)] bg-paper" : "border-hairline bg-surface")}>
              <span className="block font-semibold">{on[i] ? "✓ " : ""}{one.name}</span>
              <span className="block text-muted">{one.note}</span>
            </button>
          ))}
        </div>
        <ul className="space-y-1 text-xs text-ink" aria-label="What the plan must take care of">
          {needs.map((need) => (
            <li key={need.name} className="flex justify-between gap-3 border-b border-hairline pb-1">
              <span>{need.name}</span>
              <span className={clsx("text-right font-mono", !need.ok && "font-bold")}>{need.state} {need.ok ? "✓" : "✕"}</span>
            </li>
          ))}
        </ul>
      </Columns>
      <Facts items={[
        { label: "Your plan", value: allowed ? value : "not allowed" },
        { label: "Best plan", value: shown || found ? best.value : "?" },
        { label: model.goal === "max" ? "No plan can be worth more than" : "No plan can cost less than", value: Number(best.bound.toNumber().toFixed(1)), note: "bound of the relaxation" },
      ]} />
      {shown || found
        ? <Remark>{name}: a best plan is {model.switches.filter((_, i) => best.on[i]).map((one) => one.name).join(", ")}. {note}</Remark>
        : <button type="button" className={clsx(button, "print:hidden")} onClick={() => { setShown(true); setOn(best.on); }}>Show the best plan</button>}
    </Widget>
  );
}

"use client";

import React, { useState } from "react";
import clsx from "clsx";
import { Checkbox, Presets } from "@/components/kit/Controls";
import { Remark, Widget } from "@/components/kit/Widget";

const FEATURES = {
  whole: "Some answers are yes or no, or must be whole numbers",
  curve: "Costs or effects do not grow in proportion",
  unknown: "Important numbers are not known when you decide",
  again: "You decide again and again, and each decision changes what comes next",
  other: "Somebody else also decides and wants something different",
  goals: "There are several goals that pull in different directions",
  flow: "Something moves through a network of places or matches up in pairs",
  order: "The order of jobs matters",
  wait: "People or jobs arrive at random and wait",
  stock: "You keep a stock and refill it",
  huge: "The problem is too large to solve in one piece",
} as const;
type Feature = keyof typeof FEATURES;
type Chosen = Partial<Record<Feature, boolean>>;

interface Branch {
  name: string;
  asks: string;
  chapters: string[];
  /** The reason this branch fits, or undefined if it does not */
  fits: (on: Chosen) => string | undefined;
}

const BRANCHES: Branch[] = [
  {
    name: "Linear programming",
    asks: "How much of each, when everything is proportional?",
    chapters: ["LP-01"],
    fits: (on) =>
      on.whole || on.order ? "It gives a bound on the best answer, and the methods for whole numbers solve it again and again."
      : on.curve || on.wait || on.again ? undefined
      : "Amounts, proportional effects and limits. This is the place to begin.",
  },
  {
    name: "Networks",
    asks: "Which way should things go, and who gets what?",
    chapters: ["NET-01"],
    fits: (on) => (on.flow ? (on.whole && (on.huge || on.order || on.goals) ? "The network is still there, but side conditions take away its best property: whole answers for free." : "For pure flows and pairings there are very fast methods, and the answers come out whole by themselves.") : undefined),
  },
  {
    name: "Integer programming",
    asks: "Which ones, how many, open or closed?",
    chapters: ["IP-01"],
    fits: (on) => (on.whole ? "A yes or no becomes a variable that is 0 or 1. That can express almost any rule, but it can take long to solve." : on.order ? "“This job before that one” is a yes or no." : undefined),
  },
  {
    name: "Nonlinear programming",
    asks: "What if the curve matters?",
    chapters: ["NLP-01"],
    fits: (on) => (on.curve ? "Slopes show the way. If the problem is convex, the best point nearby is the best of all." : undefined),
  },
  {
    name: "Scheduling",
    asks: "What comes first?",
    chapters: ["APP-04"],
    fits: (on) => (on.order ? "Some orders can be found by sorting, such as shortest job first. Most real shops need a search." : undefined),
  },
  {
    name: "Inventory",
    asks: "How much to order, and when?",
    chapters: ["APP-01"],
    fits: (on) => (on.stock ? `Ordering costs money and so does keeping.${on.unknown ? " Unknown demand adds a safety stock." : ""}` : undefined),
  },
  {
    name: "Stochastic and robust optimization",
    asks: "What to do before you know?",
    chapters: ["UNC-02"],
    fits: (on) => (on.unknown ? "Plan for many futures at once, or for the worst within reason, and keep some freedom for later." : undefined),
  },
  {
    name: "Dynamic programming",
    asks: "What is the best next step, seen from here?",
    chapters: ["DYN-01", "STO-01"],
    fits: (on) => (on.again ? `Work backward: a decision is good if it leaves you in a good place.${on.unknown || on.wait ? " With chance in it, this is a Markov decision process." : ""}` : undefined),
  },
  {
    name: "Queues",
    asks: "How long will they wait, and how many servers do we need?",
    chapters: ["STO-03"],
    fits: (on) => (on.wait ? "Averages mislead here. A desk that is busy 95 percent of the time has long lines." : undefined),
  },
  {
    name: "Games and several goals",
    asks: "What if they react, or if we want two things?",
    chapters: ["GAM-04"],
    fits: (on) => (on.other ? "Your best choice depends on theirs, so look for a pair of choices that neither side wants to leave." : on.goals ? "There is no single best answer. Show the trade-offs, and let people choose." : undefined),
  },
  {
    name: "Decomposition",
    asks: "Can we split it?",
    chapters: ["BIG-01"],
    fits: (on) => (on.huge ? "Solve pieces and let prices or cuts coordinate them." : undefined),
  },
  {
    name: "Heuristics",
    asks: "What is good enough, soon enough?",
    chapters: ["BIG-06"],
    fits: (on) => (on.huge && (on.whole || on.order || on.flow) ? "Build a good answer fast and improve it. You lose the proof that it is the best." : undefined),
  },
];

const EXAMPLES: { label: string; features: Feature[] }[] = [
  { label: "A workshop's week", features: [] },
  { label: "Sandwiches for tomorrow", features: ["unknown", "stock"] },
  { label: "School buses", features: ["whole", "flow", "order", "goals", "huge"] },
  { label: "A call center", features: ["whole", "unknown", "wait"] },
  { label: "Savings in funds", features: ["curve", "unknown", "goals"] },
  { label: "Prices against a rival", features: ["curve", "again", "other"] },
];

/** Describes a decision by its features and shows which branches of the field answer it. */
export function FieldMapViz({ links }: { links: Record<string, { text: string; href: string }> }) {
  const [features, setFeatures] = useState<Chosen>({});
  const found = BRANCHES.map((branch) => ({ ...branch, why: branch.fits(features) }));
  const count = found.filter(({ why }) => why).length;

  return (
    <Widget
      title="A map of the field"
      about="Think of a decision and tick what is true about it. The branches that can help light up, each with its reason."
      result={`${count} of ${BRANCHES.length} branches`}
      onReset={() => setFeatures({})}
      tries={[
        "Leave everything unticked. A plain question of amounts needs only linear programming.",
        "Choose “School buses”. One question touches half of the field, and the last box explains why nobody solves it exactly.",
        "Tick the features of a decision from your own work, and start reading at the branches that light up.",
      ]}
    >
      <Presets items={EXAMPLES} onPick={({ features }) => setFeatures(Object.fromEntries(features.map((one) => [one, true])))} />
      <div className="grid gap-x-5 gap-y-2 sm:grid-cols-2">
        {(Object.keys(FEATURES) as Feature[]).map((one) => (
          <Checkbox key={one} checked={Boolean(features[one])} onChange={(value) => setFeatures({ ...features, [one]: value })}>{FEATURES[one]}</Checkbox>
        ))}
      </div>
      <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
        {found.map(({ name, asks, why, chapters }) => (
          <li key={name} className={clsx("rounded border p-2.5 text-xs", why ? "border-[var(--border-color)] bg-[var(--bg-subtle)] text-ink" : "border-hairline text-muted print:text-ink")}>
            <p className="font-semibold">{name}</p>
            <p className="italic">{asks}</p>
            {why && <p className="mt-1.5 leading-relaxed">{why}</p>}
            <p className="mt-1.5">
              {chapters.map((id, i) => <React.Fragment key={id}>{i > 0 && ", "}<a href={links[id].href} className="underline">{links[id].text}</a></React.Fragment>)}
            </p>
          </li>
        ))}
      </ul>
      {count === 0 && <Remark>Nothing lights up yet. Tick what else is true about your decision.</Remark>}
      <Remark>The map gives a first idea and no verdict. Two people can describe the same decision in different ways, and both models can be useful.</Remark>
    </Widget>
  );
}

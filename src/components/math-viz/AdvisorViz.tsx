"use client";

import React, { useState } from "react";
import { Choice, Presets } from "@/components/kit/Controls";
import { Remark, Widget } from "@/components/kit/Widget";
import { advise, type Features } from "@/lib/or/advisor";

const REQUESTS: ({ label: string } & Features)[] = [
  { label: "Next week's products", decide: "amounts", shape: "straight", chance: "known", size: "small", need: "proof" },
  { label: "Nurses and shifts", decide: "choices", shape: "straight", chance: "known", size: "large", need: "soon" },
  { label: "Vans at six", decide: "choices", shape: "straight", chance: "known", size: "huge", need: "soon" },
  { label: "Coats for winter", decide: "amounts", shape: "bowl", chance: "once", size: "small", need: "proof" },
  { label: "Savings", decide: "amounts", shape: "bowl", chance: "known", size: "large", need: "proof" },
  { label: "Juice in one tank", decide: "amounts", shape: "valleys", chance: "known", size: "small", need: "proof" },
  { label: "Agents on the phone", decide: "choices", shape: "simulation", chance: "once", size: "small", need: "soon" },
  { label: "An old machine", decide: "choices", shape: "straight", chance: "again", size: "small", need: "proof" },
];
const START: Features = REQUESTS[0];

/** Describe a decision, and get a class of model, a method, its promise and the reasons. */
export function AdvisorViz({ links }: { links: Record<string, { text: string; href: string }> }) {
  const [features, setFeatures] = useState<Features>(START);
  const { model, method, promise, why, first, read } = advise(features);
  const set = (part: Partial<Features>) => setFeatures({ ...features, ...part });

  return (
    <Widget
      title="Which model, which method?"
      about="Answer five questions about a decision. The answer names a class of model, a method, and what you may promise."
      result={model}
      onReset={() => setFeatures(START)}
      tries={[
        "Take “Next week's products” and change one answer at a time. Which single change costs you the proof?",
        "Take “Vans at six” and ask for a proof. The method changes, and so does the sentence under the plan.",
        "Describe a decision from your own work. If you hesitate at a question, ask it in your next meeting.",
      ]}
    >
      <Presets items={REQUESTS} onPick={({ decide, shape, chance, size, need }) => setFeatures({ decide, shape, chance, size, need })} />
      <div className="grid gap-x-5 gap-y-3 sm:grid-cols-2">
        <Choice label="What do you decide?" value={features.decide} options={{ amounts: "amounts", choices: "yes or no, or counts", both: "both" }} onChange={(decide) => set({ decide })} />
        <Choice label="How do effects grow?" value={features.shape} options={{ straight: "in proportion", bowl: "each more helps less", valleys: "it has several valleys", simulation: "no formula" }} onChange={(shape) => set({ shape })} />
        <Choice label="What do you know when you decide?" value={features.chance} options={{ known: "enough", once: "chance comes after", again: "chance, then decide again" }} onChange={(chance) => set({ chance })} />
        <Choice label="How many decisions?" value={features.size} options={{ small: "up to hundreds", large: "many thousands", huge: "far more" }} onChange={(size) => set({ size })} />
        <Choice label="What do you need?" value={features.need} options={{ proof: "a proof, or a bound", soon: "a good plan soon" }} onChange={(need) => set({ need })} />
      </div>
      <dl className="grid gap-2 text-sm sm:grid-cols-2">
        {[["Model", model], ["Method", method], ["You may promise", promise], ["Try this first", first]].map(([name, text]) => (
          <div key={name} className="rounded border border-hairline p-2.5">
            <dt className="text-xs text-muted">{name}</dt>
            <dd className="mt-0.5 font-medium text-ink">{text}</dd>
          </div>
        ))}
      </dl>
      <div className="text-sm text-ink">
        <p className="font-semibold">Why</p>
        <ul className="mt-1 list-disc space-y-1 pl-5">{why.map((reason) => <li key={reason}>{reason}</li>)}</ul>
        <p className="mt-2">Read: {read.map((id, i) => <React.Fragment key={id}>{i > 0 && ", "}<a href={links[id].href} className="underline">{links[id].text}</a></React.Fragment>)}</p>
      </div>
      <Remark>This is where to start, and no verdict. The best question to ask is why your case should be different.</Remark>
    </Widget>
  );
}

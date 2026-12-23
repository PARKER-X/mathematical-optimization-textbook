import { usd } from "../../format.ts";
import type { Rule, Study } from "../study.ts";

const PROJECTS = [
  { name: "p1", label: "new planning software" },
  { name: "p2", label: "small packing line" },
  { name: "p3", label: "reports on top of the software" },
  { name: "p4", label: "large packing line" },
  { name: "p5", label: "solar roof" },
];
const DATA = { cost: [40, 35, 30, 50, 25], worth: [75, 65, 60, 95, 45], budget: 100, oneLine: true, must: [] as number[] };
type Data = typeof DATA;
const all = PROJECTS.map(({ name }) => name);

export const projects: Study<Data> = {
  title: "Which projects get the money?",
  message: {
    from: "Toni, who runs the finances of a packaging firm",
    parts: [
      { text: "Five projects have asked for money, and the board wants a list of those we start this year.", role: "decision", why: "Yes or no for each project." },
      { text: "They cost 40, 35, 30, 50 and 25 thousand USD, and we expect them to bring in 75, 65, 60, 95 and 45 thousand in today’s money.", role: "data", why: "Known costs and estimated benefits. The model treats both as certain, and the people who wrote the estimates wanted their project." },
      { text: "We have 100 thousand.", role: "limit", why: "The money can be spent once." },
      { text: "The small and the large packing line stand in the same corner of the hall.", role: "limit", why: "Said in passing, and yet a rule: not both of them." },
      { text: "The reports need the new planning software.", role: "limit", why: "If the reports start, the software has to start too. The software without the reports is fine." },
      { text: "The large line has the best return in total, so production is sure that it will be on the list.", role: "aside", why: "An opinion about the answer." },
      { text: "We want the most value for the money.", role: "goal", why: "The sum of the benefits. Toni says value for the money, but a ratio is a different goal: with the best ratio alone, we would start one project and keep the rest of the money." },
    ],
  },
  names: [
    { text: "p1 to p5: 1 if the project starts, 0 if not", role: "variable", why: "Five yes-or-no decisions, which make 32 possible lists." },
    { text: "The money spent on each project", role: "derived", why: "A project gets its whole cost or nothing. As amounts, the model would start half a packing line." },
    { text: "The value of project 3", role: "data", why: "An estimate, but not something the board decides." },
    { text: "The money that is left", role: "derived", why: "100 minus what is spent. It has no value in this model, and that is an assumption." },
    { text: "The most important project", role: "vague", why: "Important for what? If a project has to be on the list, that is a rule." },
  ],
  labels: Object.fromEntries(PROJECTS.map(({ name, label }) => [name, label])),
  data: DATA,
  value: { label: "Value", show: (value) => `${usd(1000 * value)}`, goal: "max" },
  model: ({ cost, worth, budget, oneLine, must }) => {
    const rules: Rule[] = [
      { name: "The budget", hint: "Add up the cost of the projects that start.", lines: [`budget: ${cost.map((value, i) => `${value}${all[i]}`).join(" + ")} <= ${budget}`], unit: "thousand USD", bar: true },
      {
        name: "Reports need the software",
        hint: "If p3 is 1, then p1 has to be 1. If p3 is 0, p1 is free. One line does it.",
        lines: ["needs software: p3 <= p1"],
        broken: () => "It starts the reports without the software they are made from.",
      },
    ];
    if (oneLine) rules.push({ name: "One packing line", hint: "At most one of p2 and p4.", lines: ["one corner: p2 + p4 <= 1"], broken: () => "It puts two packing lines into the same corner." });
    for (const i of must) rules.push({ name: "A project the board wants", hint: "", lines: [`board: p${i + 1} >= 1`], broken: () => `The ${PROJECTS[i].label} is missing.` });
    return { goal: `max ${worth.map((value, i) => `${value}${all[i]}`).join(" + ")}`, rules, kinds: [`yesno ${all.join(", ")}`] };
  },
  hand: {
    about: "Pick the projects.",
    knobs: ({ cost, worth }) => PROJECTS.map(({ name, label }, i) => ({ name, label: `${label[0].toUpperCase()}${label.slice(1)}: costs ${cost[i]}, brings ${worth[i]}`, max: 1, yesNo: true })),
    complete: (plan) => plan,
    tries: [
      "Take the project with the highest value first, then the next one that still fits. You end at 170 thousand with 10 thousand left over.",
      "Take the best value per dollar first instead. The reports lead that list, and they cannot start alone.",
      "Find a list that spends exactly 100 thousand.",
    ],
  },
  challenges: [
    {
      name: "A little more money",
      news: "“If I ask the board for 5 thousand more, is there something to do with it?”",
      change: { budget: 105 },
      why: (before, after) => `Yes: the reports take the place of the solar roof, and the list is worth ${usd(1000 * (after.value! - before.value!))} more. With yes-or-no decisions a small amount can open a door, and the next small amount can do nothing. So do not trust a price per dollar here. Solve again for each budget you want to discuss.`,
    },
    {
      name: "A budget cut",
      news: "“The board gives us only 90.”",
      change: { budget: 90 },
      why: (before, after) => `The loss is ${usd(1000 * (before.value! - after.value!))}. The two projects of the new list are not a part of the old list with something crossed out. After a cut, start again from the whole list.`,
    },
    {
      name: "A favorite",
      news: "“The owner wants the reports, whatever the model says.”",
      change: { must: [2] },
      why: (before, after) => `The reports bring the software with them, and there is room for one more. The wish costs ${usd(1000 * (before.value! - after.value!))}. Saying this number is more useful than arguing about the wish.`,
    },
    {
      name: "Another corner",
      news: "“We found space for a second packing line.”",
      change: { oneLine: false },
      why: () => "Nothing changes. Both lines together cost 85 thousand, and for the rest there is nothing that fits. The rule was in the model, but it did not hold the best plan back.",
    },
  ],
};

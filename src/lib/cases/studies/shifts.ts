import { number, usd } from "../../format.ts";
import type { Rule, Study } from "../study.ts";

const BLOCKS = ["06 to 10", "10 to 14", "14 to 18", "18 to 22"];
const SHIFTS = [
  { name: "m", label: "morning shift", covers: [0, 1] },
  { name: "d", label: "midday shift", covers: [1, 2] },
  { name: "a", label: "afternoon shift", covers: [2, 3] },
  { name: "h", label: "half shift", covers: [1] },
];
const DATA = { need: [2, 5, 4, 2], pay: [160, 170, 180], half: null as number | null, desks: Infinity };
type Data = typeof DATA;

export const shifts: Study<Data> = {
  title: "How many people on each shift?",
  message: {
    from: "Alex, shift lead in a parcel warehouse",
    parts: [
      { text: "I have to say how many people come to each shift tomorrow: morning, midday or afternoon.", role: "decision", why: "Three whole numbers." },
      { text: "The morning shift works from 6 to 14, midday from 10 to 18 and afternoon from 14 to 22.", role: "data", why: "It fixes which shift helps at which time. In the model it becomes a table of zeros and ones." },
      { text: "We need 2 people from 6 to 10, 5 from 10 to 14, 4 from 14 to 18 and 2 from 18 to 22.", role: "limit", why: "One limit for each part of the day. More people than needed are allowed, fewer are not." },
      { text: "A person costs 160 USD on the morning shift, 170 at midday and 180 in the afternoon.", role: "data", why: "Known numbers, one for each shift." },
      { text: "People here like the midday shift best.", role: "aside", why: "Not a rule today. When single people are planned, wishes like this one enter the model." },
      { text: "It should cost as little as possible.", role: "goal", why: "The pay of all shifts together." },
    ],
  },
  names: [
    { text: "m, d, a: people on the morning, midday and afternoon shift", role: "variable", why: "What Alex decides. The unit is people." },
    { text: "The people present in each part of the day", role: "derived", why: "From 10 to 14 it is m + d. A tempting choice, because the message gives the need per part of the day. But then nothing says that a person stays for eight hours, and the plan could send people home after four." },
    { text: "Which person works which shift", role: "variable", why: "A good choice if names matter, for example for rest times. Here it only makes the model larger: people are the same to the message." },
    { text: "The need from 10 to 14", role: "data", why: "It comes from the expected parcels. Alex does not decide it." },
    { text: "Enough staff", role: "vague", why: "Enough for what? The message says it in four numbers." },
  ],
  labels: Object.fromEntries(SHIFTS.map(({ name, label }) => [name, label])),
  data: DATA,
  value: { label: "Pay for the day", show: usd, goal: "min" },
  model: ({ need, pay, half, desks }) => {
    const used = SHIFTS.filter(({ name }) => name !== "h" || half !== null);
    const costs = [...pay, half];
    const rules: Rule[] = [
      {
        name: "Enough people all day",
        hint: "For each part of the day, add up the shifts that are present then.",
        lines: BLOCKS.map((block, t) => `from ${block}: ${used.filter(({ covers }) => covers.includes(t)).map(({ name }) => name).join(" + ")} >= ${need[t]}`),
        unit: "people",
        bar: true,
        broken: (plan, line) => {
          const t = BLOCKS.findIndex((block) => line.endsWith(block));
          const there = SHIFTS.filter(({ covers }) => covers.includes(t)).reduce((sum, { name }) => sum + (plan[name] ?? 0), 0);
          return `From ${BLOCKS[t]} there ${there === 1 ? "is" : "are"} ${number(there)}, and ${need[t]} are needed.`;
        },
      },
    ];
    if (Number.isFinite(desks)) {
      const present = (t: number) => used.filter(({ covers }) => covers.includes(t)).map(({ name }) => name).join(" + ");
      rules.push({ name: "Places to work", hint: "", lines: BLOCKS.map((block, t) => `places ${block}: ${present(t)} <= ${desks}`) });
    }
    return { goal: `min ${used.map(({ name }, i) => `${costs[i]}${name}`).join(" + ")}`, rules, kinds: [`whole ${used.map(({ name }) => name).join(", ")}`] };
  },
  hand: {
    about: "Set the number of people on each shift. A person counts for all eight hours.",
    knobs: () => SHIFTS.slice(0, 3).map(({ name, label }, i) => ({ name, label: `${label[0].toUpperCase()}${label.slice(1)}`, max: 8, unit: "people", start: [2, 3, 2][i] })),
    complete: (plan) => plan,
    tries: [
      "The figure opens with a plan that works. From 14 to 18 there is one person more than needed.",
      "Move one person from midday to the morning. Everything is still covered, and it costs 10 USD less.",
      "Take away anyone from there. Some part of the day is short at once.",
    ],
  },
  challenges: [
    {
      name: "A busier evening",
      news: "“From 18 to 22 we need 4 people tomorrow, not 2.”",
      change: { need: [2, 5, 4, 4] },
      why: (before, after) => `Two more people come in the afternoon, and they are there from 14 to 18 as well. So nobody is needed at midday for those hours, and the two midday people come in the morning instead, which is cheaper. In the end the evening costs ${usd(after.value! - before.value!)} more, not the 360 USD of two afternoon shifts.`,
    },
    {
      name: "Half shifts",
      news: "“Some people would come only from 10 to 14, for 95 USD.”",
      change: { half: 95 },
      why: (before, after) => `The peak from 10 to 14 lasts four hours, and until now eight had to be paid for it. One half shift covers it now and saves ${usd(before.value! - after.value!)}. The hour is more expensive, the day is cheaper.`,
    },
    {
      name: "A higher peak",
      news: "“A second truck comes at noon. We need 8 people from 10 to 14.”",
      change: { need: [2, 8, 4, 2] },
      why: (before, after) => `Three more people are needed, and they come in the morning, because that is the cheapest shift that covers the peak. Each one costs ${usd((after.value! - before.value!) / 3)}.`,
    },
    {
      name: "Only four desks",
      news: "“The hall is being repaired. There is room for only 4 people at a time.”",
      change: { desks: 4 },
      why: () => "No plan exists: 5 people are needed from 10 to 14, and 4 fit into the hall. The two rules clash in the same four hours. The answer is not a better plan but another hall, or fewer parcels at noon.",
    },
  ],
};

import { number, usd } from "../../format.ts";
import type { Study } from "../study.ts";

const HOURS = [1, 2, 3, 4];
const DATA = { load: [4, 8, 12, 4], price: [40, 60, 120, 50], peakPrice: 100, size: 4, power: 4, kept: 1 };
type Data = typeof DATA;

export const energy: Study<Data> = {
  title: "When should the battery charge?",
  message: {
    from: "Noor, energy manager of a foundry",
    parts: [
      { text: "We have bought a battery, and now somebody has to decide for each hour whether it charges, waits or gives power back.", role: "decision", why: "One choice per hour, and it is an amount, not only yes or no." },
      { text: "In the four hours that matter, the ovens need 4, 8, 12 and 4 megawatt-hours.", role: "limit", why: "The numbers are data. That the ovens must get them is a limit: power needed equals power delivered, in every hour." },
      { text: "A megawatt-hour from the grid costs 40, 60, 120 and 50 USD in these hours.", role: "data", why: "Known one day ahead in this story. The differences between hours are what a battery can earn from." },
      { text: "On top of that, the grid operator charges 100 USD for each megawatt of our highest hour.", role: "data", why: "A known price, but for something unusual: not for a sum, for a maximum. That needs a small trick in the model." },
      { text: "The battery stores 4 megawatt-hours, can charge or deliver at most 4 megawatts, and is empty in the morning.", role: "limit", why: "Three limits in one sentence: size, speed and starting point." },
      { text: "The foundry next door has the same battery and is very happy with it.", role: "aside", why: "Their prices and their ovens may be quite different." },
      { text: "The bill should be as low as possible.", role: "goal", why: "Energy and peak charge together." },
    ],
  },
  names: [
    { text: "c1 to c4, d1 to d4: energy that goes into the battery and out of it in each hour", role: "variable", why: "What Noor decides, in megawatt-hours. Two names per hour are easier than one that can be negative, because losses hit only one direction." },
    { text: "g1 to g4: energy taken from the grid in each hour", role: "derived", why: "It follows from the ovens and the battery, but the bill is written in it. So it gets a name and an equation." },
    { text: "e1 to e4: energy in the battery at the end of each hour", role: "derived", why: "It connects the hours, like stock in a shop. Without it, the battery could deliver what it never took in." },
    { text: "peak: the highest of g1 to g4", role: "derived", why: "The bill needs it. A maximum is not linear, but “at least as high as every hour” is, and the price pushes it down onto the highest hour." },
    { text: "The price of power in hour 3", role: "data", why: "Noor takes it as it comes. A very large buyer could change it, and then it would not be data." },
    { text: "Whether the battery is used well", role: "vague", why: "The bill will tell. A battery that is full all day looks well used and earns nothing." },
  ],
  labels: {
    ...Object.fromEntries(HOURS.map((t) => [`g${t}`, `grid in hour ${t}`])),
    ...Object.fromEntries(HOURS.map((t) => [`c${t}`, `charge in hour ${t}`])),
    ...Object.fromEntries(HOURS.map((t) => [`d${t}`, `deliver in hour ${t}`])),
    ...Object.fromEntries(HOURS.map((t) => [`e${t}`, `in the battery after hour ${t}`])),
    peak: "highest hour",
  },
  data: DATA,
  value: { label: "Bill", show: usd, goal: "min" },
  compare: ["g1", "g2", "g3", "g4", "peak"],
  longGoal: true,
  model: ({ load, price, peakPrice, size, power, kept }) => ({
    goal: `min ${HOURS.map((t) => `${price[t - 1]}g${t}`).join(" + ")} + ${peakPrice}peak`,
    rules: [
      {
        name: "The ovens get their power",
        hint: "What comes from the grid and out of the battery equals what the ovens need and what goes into the battery.",
        lines: HOURS.map((t) => `ovens ${t}: g${t} + d${t} - c${t} = ${load[t - 1]}`),
        broken: (plan, line) => {
          const t = Number(line.slice(-1));
          return `In hour ${t} the ovens get ${number(plan[`g${t}`] + plan[`d${t}`] - plan[`c${t}`])} megawatt-hours and need ${load[t - 1]}.`;
        },
      },
      {
        name: "The battery remembers",
        hint: "What is in it after an hour is what was in it before, plus charged, minus delivered. It starts empty.",
        lines: HOURS.map((t) => `battery ${t}: e${t} = ${t > 1 ? `e${t - 1} + ` : ""}${kept === 1 ? "" : kept}c${t} - d${t}`),
        broken: (plan, line) => {
          const t = Number(line.slice(-1));
          const real = (t > 1 ? plan[`e${t - 1}`] : 0) + kept * plan[`c${t}`] - plan[`d${t}`];
          return `It claims ${number(plan[`e${t}`])} megawatt-hours in the battery after hour ${t}. Counting what went in and out gives ${number(real)}.`;
        },
      },
      {
        name: "The size of the battery",
        hint: "One line for each hour.",
        lines: HOURS.map((t) => `size ${t}: e${t} <= ${size}`),
        broken: (plan, line) => `After hour ${line.slice(-1)} it holds ${number(plan[`e${line.slice(-1)}`])} megawatt-hours in a battery for ${size}.`,
      },
      {
        name: "The speed of the battery",
        hint: "Charging and delivering are each limited to 4 megawatts. That makes two lines for each hour.",
        lines: HOURS.flatMap((t) => [`charging ${t}: c${t} <= ${power}`, `delivering ${t}: d${t} <= ${power}`]),
        broken: (plan, line) => `In hour ${line.slice(-1)} it moves ${number(plan[`${line[0]}${line.slice(-1)}`])} megawatts, and the battery can do ${power}.`,
      },
      {
        name: "The highest hour",
        hint: "peak has to be at least as high as the grid in every hour.",
        lines: HOURS.map((t) => `highest ${t}: g${t} <= peak`),
        broken: (plan, line) => `It pays for a highest hour of ${number(plan.peak)} megawatts, but takes ${number(plan[`g${line.slice(-1)}`])} in hour ${line.slice(-1)}.`,
      },
    ],
    kinds: [],
  }),
  hand: {
    about: "Choose what the battery does in each hour. To the right it charges, to the left it delivers.",
    knobs: ({ power }) => HOURS.map((t) => ({ name: `b${t}`, label: `Battery in hour ${t}`, min: -power, max: power, step: 0.5, unit: "MWh" })),
    complete: (knobs, { load, kept }) => {
      const plan: Record<string, number> = {};
      let stored = 0;
      for (const t of HOURS) {
        const moved = knobs[`b${t}`];
        [plan[`c${t}`], plan[`d${t}`]] = [Math.max(0, moved), Math.max(0, -moved)];
        stored += kept * plan[`c${t}`] - plan[`d${t}`];
        plan[`e${t}`] = stored;
        plan[`g${t}`] = load[t - 1] + moved;
      }
      plan.peak = Math.max(...HOURS.map((t) => plan[`g${t}`]));
      return plan;
    },
    settings: (plan) => Object.fromEntries(HOURS.map((t) => [`b${t}`, plan[`c${t}`] - plan[`d${t}`]])),
    watch: (plan, { price, peakPrice }) => [
      ...HOURS.map((t) => ({ label: `Grid, hour ${t}`, value: `${number(plan[`g${t}`])} MWh`, note: `${number(plan[`e${t}`])} in the battery after it` })),
      { label: "Energy", value: usd(HOURS.reduce((sum, t) => sum + price[t - 1] * plan[`g${t}`], 0)) },
      { label: "Peak charge", value: usd(peakPrice * plan.peak) },
    ],
    tries: [
      "Leave everything at 0. That is the bill without a battery: 3,480 USD.",
      "Charge 4 in hour 1 and deliver 4 in hour 3. The bill falls by 720 USD, and only 320 of them come from the cheaper energy.",
      "Charge in hour 2 instead. The energy still gets cheaper, but hour 2 is now as high as hour 3 was, and the peak charge is back.",
    ],
  },
  challenges: [
    {
      name: "No peak charge",
      news: "“The peak charge will be dropped next year. Is the battery still worth it?”",
      change: { peakPrice: 0 },
      why: () => "The battery does the same as before, because buying at 40 USD and using at 120 is still the best it can do. But it saves only 320 USD instead of 720. More than half of its value was in the peak charge, so a change of the tariff matters more to Noor than the price of power.",
    },
    {
      name: "A larger battery",
      news: "“For the next plant they offer us one with twice the size, 8 megawatt-hours, and the same speed.”",
      change: { size: 8 },
      why: () => `It would save nothing, because the ovens need the most in only one hour, and the battery can deliver only 4 megawatts in it. Here the speed is the limit, not the size.`,
    },
    {
      name: "Losses",
      news: "“The data sheet says that only 90% of what goes in comes out again.”",
      change: { kept: 0.9 },
      why: (before, after) => `The battery is still used, but the bill is ${usd(after.value! - before.value!)} higher. To have 4 megawatt-hours it would have to take in more than 4, and it cannot do that in one hour. So it also charges a little in hour 2, and the highest hour rises to ${number(after.x!.peak)}.`,
    },
    {
      name: "The same price all day",
      news: "“Our new contract has one price, 70 USD in every hour. The peak charge stays.”",
      change: { price: [70, 70, 70, 70] },
      why: () => "Nothing can be earned from the price any more, but the battery still lowers the highest hour from 12 to 8 and saves 400 USD. It is now used only against the peak.",
    },
  ],
};

import { number, usd } from "../../format.ts";
import type { Study } from "../study.ts";

const PRODUCTS = [
  { name: "v", many: "valves" },
  { name: "p", many: "pumps" },
  { name: "m", many: "manifolds" },
];

const DATA = {
  margin: [40, 50, 75],
  fee: [200, 150, 450],
  least: [10, 10, 5],
  most: [45, 40, 25],
  cnc: 120,
  heat: 90,
  assembly: 100,
  /** Products that have to run */
  promised: [] as number[],
};
type Data = typeof DATA;

/** Hours per piece, and once for the setup */
const HOURS = {
  cnc: { piece: [2, 1, 3], setup: [4, 3, 6] },
  heat: { piece: [1, 1.5, 2], setup: [1, 1, 2] },
  assembly: { piece: [1, 2, 2.5], setup: [1, 1, 2] },
};

const sum = (values: number[], prefix = "") => values.map((value, i) => `${value}${prefix}${PRODUCTS[i].name}`).join(" + ");

export const production: Study<Data> = {
  title: "Which products should run next week?",
  message: {
    from: "Dana, production manager at Apex",
    parts: [
      { text: "Next week we can make valves, pumps and manifolds, and I have to say on Friday which of them run and how many of each.", role: "decision", why: "This is what Dana controls. There are two decisions in it: whether a product runs, and how many pieces." },
      { text: "After material and labor a valve leaves us 40 USD, a pump 50 and a manifold 75.", role: "data", why: "Known numbers. They tell what a piece is worth, not what to do." },
      { text: "Before the first piece of a product we set the machines up for it. That costs 200 USD for valves, 150 for pumps and 450 for manifolds, whether we then make one piece or forty.", role: "data", why: "Also known numbers. The end of the sentence matters most: the cost comes once, not per piece. That is what makes the problem hard." },
      { text: "The CNC machines have 120 hours next week, heat treatment has 90 and assembly 100, and setting up takes some of those hours too.", role: "limit", why: "No plan may use more hours than there are. The sentence also warns that setups use the same hours." },
      { text: "Sales keeps asking for manifolds, because nothing else earns 75 USD apiece.", role: "aside", why: "This is an opinion about the answer. A model that contains the answer cannot find a better one." },
      { text: "If we run a product at all, sales needs at least 10 valves, 10 pumps or 5 manifolds of it, and they cannot sell more than 45, 40 or 25.", role: "limit", why: "Two limits for each product. The small one holds only if the product runs, so it depends on a decision." },
      { text: "The new manifold won a design award in spring.", role: "aside", why: "Pleasant, but no plan becomes better or worse through it." },
      { text: "I want the plan that leaves the most money at the end of the week.", role: "goal", why: "One number that ranks all plans: the money the pieces bring, minus the setups." },
    ],
  },
  names: [
    { text: "v, p, m: pieces of each product made next week", role: "variable", why: "Dana decides them, and the hours and the money follow from them. The unit is pieces per week." },
    { text: "rv, rp, rm: 1 if the product runs, 0 if not", role: "variable", why: "Without them the model cannot say “200 USD once”. A cost that comes once needs something that is either 0 or 1." },
    { text: "The total number of pieces made", role: "derived", why: "It follows from v, p and m. As the only variable it would be too little: 60 pieces could need 60 CNC hours or 180." },
    { text: "The CNC hours in the week", role: "data", why: "Given for next week. If Dana could buy hours, the bought hours would be a decision." },
    { text: "The CNC hours used by valves", role: "derived", why: "It is 2v plus 4 if valves run. A name for it is allowed but not needed." },
    { text: "A good mix of products", role: "vague", why: "Nobody could check whether a number for this is right. A variable needs a unit." },
  ],
  labels: { v: "valves", p: "pumps", m: "manifolds", rv: "valves run", rp: "pumps run", rm: "manifolds run" },
  data: DATA,
  value: { label: "Money left", show: usd, goal: "max" },
  model: ({ margin, fee, least, most, promised, ...capacity }) => ({
    goal: `max ${sum(margin)} - ${fee.map((value, i) => `${value}r${PRODUCTS[i].name}`).join(" - ")}`,
    rules: [
      ...(["cnc", "heat", "assembly"] as const).map((machine) => {
        const name = { cnc: "CNC hours", heat: "Heat treatment hours", assembly: "Assembly hours" }[machine];
        return {
          name,
          hint: `There are ${capacity[machine]} hours. What uses them: each piece, and also each setup.`,
          lines: [`${machine}: ${sum(HOURS[machine].piece)} + ${sum(HOURS[machine].setup, "r")} <= ${capacity[machine]}`],
          unit: "h",
          bar: true,
        };
      }),
      {
        name: "No pieces without a setup",
        hint: "If a product does not run, its number of pieces is 0. If it runs, it is at most what sales can sell. One line can say both.",
        lines: PRODUCTS.map(({ name, many }, i) => `most ${many}: ${name} <= ${most[i]}r${name}`),
        broken: (plan, line) => {
          const i = PRODUCTS.findIndex(({ many }) => line.endsWith(many));
          const { name, many } = PRODUCTS[i];
          return plan[`r${name}`] > 0.999 ? `It makes ${number(plan[name])} ${many}, and sales can sell only ${most[i]}.` : `It makes ${number(plan[name])} ${many} without paying for the whole setup.`;
        },
      },
      {
        name: "No tiny batches",
        hint: "If a product runs, there is a smallest number of pieces. If it does not run, 0 has to be allowed.",
        lines: PRODUCTS.map(({ name, many }, i) => `least ${many}: ${name} >= ${least[i]}r${name}`),
        broken: (plan, line) => {
          const i = PRODUCTS.findIndex(({ many }) => line.endsWith(many));
          return `It sets up for ${PRODUCTS[i].many} and makes only ${number(plan[PRODUCTS[i].name])}. Sales needs at least ${least[i]}.`;
        },
      },
      ...promised.map((i) => ({ name: "The promise", hint: "", lines: [`promise: r${PRODUCTS[i].name} >= 1`], broken: () => `It does not make any ${PRODUCTS[i].many}, but some are promised.` })),
    ],
    kinds: ["whole v, p, m", "yesno rv, rp, rm"],
  }),
  hand: {
    about: "Set how many pieces of each product to make. A product that has pieces is set up and paid for by itself.",
    knobs: ({ most }) => PRODUCTS.map(({ name, many }, i) => ({ name, label: `${many[0].toUpperCase()}${many.slice(1)}`, max: most[i], unit: "pieces" })),
    complete: ({ v, p, m }) => ({ v, p, m, rv: Number(v > 0), rp: Number(p > 0), rm: Number(m > 0) }),
    tries: [
      "Follow the advice of sales: 25 manifolds, then fill up with pumps. 17 of them fit, and the plan leaves 605 USD less than the best one.",
      "Set manifolds to 0 and find a good mix of valves and pumps. Watch which bar fills up first.",
      "Add 5 manifolds to a good plan. The setup takes 2 hours of assembly and 450 USD before the first one is made.",
    ],
  },
  compare: ["v", "p", "m"],
  challenges: [
    {
      name: "More CNC hours",
      news: "“I can get 40 more CNC hours for next week. What are they worth to us?”",
      change: { cnc: 160 },
      why: (before, after) => `Only ${usd(after.value! - before.value!)}. A few more CNC hours let the plan swap a pump for two valves, and then assembly is what is full. The other hours would stand idle. Dana should pay no more than ${usd(after.value! - before.value!)} for all 40 together.`,
    },
    {
      name: "More assembly hours",
      news: "“And if I ask assembly to stay ten hours longer instead?”",
      change: { assembly: 110 },
      why: (before, after) => `Ten hours of assembly are worth ${usd(after.value! - before.value!)}, much more than forty hours of CNC. Assembly is what holds the plan back.`,
    },
    {
      name: "A machine fails",
      news: "“One of the CNC machines is down until Wednesday. We have 72 hours left, not 120.”",
      change: { cnc: 72 },
      why: (before, after) => `The plan moves to pumps, because a pump needs one CNC hour and a valve two. Valves went from ${before.x!.v} to ${after.x!.v}. The loss is ${usd(before.value! - after.value!)} for 48 hours, or ${usd((before.value! - after.value!) / 48)} for each hour.`,
    },
    {
      name: "A promise",
      news: "“I have promised a customer some manifolds. Any number that sales accepts will do.”",
      change: { promised: [2] },
      why: (before, after) => `The promise costs ${usd(before.value! - after.value!)}. The model does not make the smallest batch of 5 but ${after.x!.m}: once the 450 USD are paid, a few more manifolds help to pay them back.`,
    },
    {
      name: "Cheaper valves",
      news: "“A competitor forces us to lower the price. From now on a valve leaves us 25 USD.”",
      change: { margin: [25, 50, 75] },
      why: (before, after) => `Valves disappear and manifolds take their place. The plan does not shift a little, it jumps, because a setup is paid in full or not at all.`,
    },
  ],
};

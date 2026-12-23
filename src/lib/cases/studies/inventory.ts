import { number, usd } from "../../format.ts";
import type { Study } from "../study.ts";

const WEEKS = [1, 2, 3, 4];
const DATA = { demand: [120, 180, 150, 200], start: 160, safety: 30, fee: 250, unit: 12, holding: 1.5, least: 80, most: 400, leftover: 30 };
type Data = typeof DATA;

export const inventory: Study<Data> = {
  title: "When should we order, and how much?",
  message: {
    from: "Kim, purchasing for a chain of garden shops",
    parts: [
      { text: "I order potting soil for the next four weeks, and each Monday I can place one order of any size the supplier accepts.", role: "decision", why: "Two decisions for each week: whether to order, and how many bags." },
      { text: "The shops will sell 120 bags in the first week, then 180, 150 and 200.", role: "data", why: "Kim treats the forecast as certain. That is a decision about the model, and it is worth coming back to." },
      { text: "We have 160 bags in stock.", role: "data", why: "The starting point. Without it the first week cannot be planned." },
      { text: "What I order on Monday arrives a week later.", role: "limit", why: "It ties the weeks together: an order in week 1 helps in week 2 and not before." },
      { text: "Each order costs 250 USD for the truck, and a bag costs 12 USD.", role: "data", why: "One cost per order and one per bag. The first one speaks for few large orders." },
      { text: "A bag that is still here at the end of a week costs us 1.50 USD for space and money tied up.", role: "data", why: "This one speaks for many small orders. The two costs pull in opposite directions." },
      { text: "The supplier does not send less than 80 bags or more than 400 at once.", role: "limit", why: "The 80 holds only if Kim orders at all. Ordering nothing is always allowed." },
      { text: "We never want to end a week with fewer than 30 bags, because the forecast is never quite right.", role: "limit", why: "A rule for every week. It is also Kim’s way to handle the uncertainty that the forecast hides." },
      { text: "The supplier has changed the color of the bags.", role: "aside", why: "No cost, no limit, no decision." },
      { text: "Please find the cheapest way through the month.", role: "goal", why: "All costs of the four weeks in one number." },
    ],
  },
  names: [
    { text: "q1 to q4: bags ordered on Monday of each week", role: "variable", why: "What Kim decides. The unit is bags." },
    { text: "z1 to z4: 1 if an order is placed in that week", role: "variable", why: "The truck costs 250 USD once per order, so the model has to know whether there is one." },
    { text: "s1 to s4: bags in stock at the end of each week", role: "derived", why: "Stock follows from the orders. We still give it a name, because both the cost and the rule of 30 bags speak about it. Then an equation has to say how it follows." },
    { text: "The bags sold in each week", role: "data", why: "The forecast. If Kim could change demand, for example with a sale, it would be a decision." },
    { text: "The average stock", role: "derived", why: "It follows from the four stocks, and it cannot replace them. An average of 100 can hide a week with nothing." },
    { text: "The best time to order", role: "vague", why: "This is the question. z1 to z4 are the same question in a form that can be computed." },
  ],
  labels: {
    ...Object.fromEntries(WEEKS.map((t) => [`q${t}`, `order in week ${t}`])),
    ...Object.fromEntries(WEEKS.map((t) => [`z${t}`, `truck in week ${t}`])),
    ...Object.fromEntries(WEEKS.map((t) => [`s${t}`, `stock after week ${t}`])),
  },
  data: DATA,
  value: { label: "Cost of the month", show: usd, goal: "min" },
  compare: ["q1", "q2", "q3", "q4", "s1", "s2", "s3", "s4"],
  model: ({ demand, start, safety, fee, unit, holding, least, most, leftover }) => ({
    goal: `min ${WEEKS.map((t) => `${fee}z${t} + ${unit}q${t} + ${holding}s${t}`).join(" + ")}`,
    rules: [
      {
        name: "Stock carries over",
        hint: "Stock at the end of a week is what was there before, plus what arrives, minus what is sold. In week 1 nothing arrives.",
        lines: WEEKS.map((t) => (t === 1 ? `week 1: s1 = ${start} - ${demand[0]}` : `week ${t}: s${t} = s${t - 1} + q${t - 1} - ${demand[t - 1]}`)),
        broken: (plan, line) => {
          const t = Number(line.slice(-1));
          const real = (t === 1 ? start : plan[`s${t - 1}`] + plan[`q${t - 1}`]) - demand[t - 1];
          return `It claims a stock of ${number(plan[`s${t}`])} bags after week ${t}. What was there and what arrives leave ${number(real)}.`;
        },
      },
      {
        name: "The reserve",
        hint: "One line for each week.",
        lines: WEEKS.map((t) => `safety ${t}: s${t} >= ${t === 4 ? leftover : safety}`),
        broken: (plan, line) => `Only ${number(plan[`s${line.slice(-1)}`])} bags are left after week ${line.slice(-1)}.`,
      },
      {
        name: "No bags without a truck",
        hint: "If no order is placed, the number of bags is 0. If one is placed, it is at most 400.",
        lines: WEEKS.map((t) => `most ${t}: q${t} <= ${most}z${t}`),
        broken: (plan, line) => {
          const t = line.slice(-1);
          return plan[`z${t}`] > 0.999 ? `It orders ${number(plan[`q${t}`])} bags at once, and the supplier sends at most ${most}.` : `It orders ${number(plan[`q${t}`])} bags in week ${t} without paying for the whole truck.`;
        },
      },
      {
        name: "The smallest order",
        hint: "If an order is placed, it has at least 80 bags. Ordering nothing stays allowed.",
        lines: WEEKS.map((t) => `least ${t}: q${t} >= ${least}z${t}`),
        broken: (plan, line) => `It pays for a truck in week ${line.slice(-1)} and orders only ${number(plan[`q${line.slice(-1)}`])} bags. The supplier wants at least ${least}.`,
      },
    ],
    kinds: ["yesno z1, z2, z3, z4"],
  }),
  hand: {
    about: "Choose the size of the order in each week. The stock follows from it.",
    knobs: ({ most }) => WEEKS.map((t) => ({ name: `q${t}`, label: `Order in week ${t}`, max: most, step: 10, unit: "bags", start: t < 4 ? [170, 150, 200][t - 1] : 0 })),
    complete: (orders, { start, demand }) => {
      const plan: Record<string, number> = {};
      let stock = start;
      for (const t of WEEKS) {
        stock += (t > 1 ? orders[`q${t - 1}`] : 0) - demand[t - 1];
        plan[`q${t}`] = orders[`q${t}`];
        plan[`z${t}`] = Number(orders[`q${t}`] > 0);
        plan[`s${t}`] = stock;
      }
      return plan;
    },
    watch: (plan) => WEEKS.map((t) => ({ label: `After week ${t}`, value: `${number(plan[`s${t}`])} bags` })),
    tries: [
      "The figure opens with an order in each week, just enough for the next one. Three trucks cost 750 USD.",
      "Move the bags of week 2 into week 1. One truck is saved, and 150 bags wait a week longer.",
      "Now put everything into weeks 1 and 2 instead. Also two trucks, but more bags wait. It costs more than the plan before.",
    ],
  },
  challenges: [
    {
      name: "Less in stock",
      news: "“I counted again. We have 140 bags, not 160.”",
      change: { start: 140 },
      why: () => "No plan exists. After the first week 20 bags are left, and Kim wants 30. An order placed today arrives too late, so nothing in the model can repair that. Kim has to accept 20 bags once, or find ten bags in another shop.",
    },
    {
      name: "A cheaper truck",
      news: "“Another carrier would take 100 USD for each truck.”",
      change: { fee: 100 },
      why: () => "Now it pays to order every week. The bags wait less, and the additional truck costs less than the waiting it saves.",
    },
    {
      name: "More safety",
      news: "“What if we keep 60 bags in reserve every week, not only 30? Another shop can give me 20 bags today.”",
      change: { safety: 60, leftover: 60, start: 180 },
      why: (before, after) => `The 20 bags are needed, because otherwise the first week would end below 60. With them, the month costs ${usd(after.value! - before.value!)} more. That is the price of the extra safety. Whether it is worth it depends on what a missed sale costs, and the message does not say.`,
    },
    {
      name: "What comes after",
      news: "“You leave me with 30 bags at the end, and May is our busiest month. I need 200 bags in stock after week 4.”",
      change: { leftover: 200 },
      why: (_, after) => `The model never thought about May. It ends after four weeks, so for it a bag that is left over is only a cost. Now it orders ${number(after.x!.q3)} bags in week 3. Every plan with an end has this problem, and a rule for the final stock is the usual cure.`,
    },
  ],
};

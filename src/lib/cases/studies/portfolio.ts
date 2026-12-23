import { fixed } from "../../format.ts";
import { ASSETS, COVARIANCE, highestReturn, solvePortfolio } from "../portfolio.ts";
import type { Plan, Study } from "../study.ts";

const KEYS = ["b", "v", "g", "t"];
const DATA = { target: 0.11, cap: 1 };
type Data = typeof DATA;
const percent = (value: number, digits = 1) => `${fixed(100 * value, digits)}%`;
const shares = (plan: Plan) => KEYS.map((key) => plan[key] / 100);
const swing = (w: number[]) => Math.sqrt(w.reduce((sum, a, i) => sum + w.reduce((row, b, j) => row + a * b * COVARIANCE[i][j], 0), 0));
const earns = (w: number[]) => w.reduce((sum, a, i) => sum + a * ASSETS[i].mean, 0);

export const portfolio: Study<Data> = {
  title: "How much risk does a return need?",
  message: {
    from: "Sasha, who looks after the endowment of a school",
    parts: [
      { text: "We have to decide which share of the money goes into each of four funds: bonds, value stocks, growth stocks and technology.", role: "decision", why: "Four shares. The total amount does not matter for them." },
      { text: "The committee expects 7%, 11%, 14% and 18% a year from them.", role: "data", why: "Estimates, and weak ones. The answer reacts strongly to them, as the challenges show." },
      { text: "We also have a table that says how much each fund swings and how much they swing together.", role: "data", why: "The covariance matrix. The second half of the sentence is the reason why mixing helps." },
      { text: "To pay the scholarships we need 11% a year on average.", role: "limit", why: "A limit from below on the expected return. The word average is honest: no single year is promised." },
      { text: "All the money is to be invested, and we may not borrow or bet on falling prices.", role: "limit", why: "The shares add up to 100%, and none is negative." },
      { text: "One of our teachers made a lot of money with technology last year.", role: "aside", why: "One year of one person says next to nothing about the next one." },
      { text: "We want to sleep well, so the value should swing as little as possible.", role: "goal", why: "Sasha wants little risk. The model measures it as standard deviation. That is a choice, and a debatable one: it counts swings upward as risk too." },
    ],
  },
  names: [
    { text: "b, v, g, t: share of the money in each fund", role: "variable", why: "What the committee decides, in percent of the whole." },
    { text: "The standard deviation of the mix", role: "derived", why: "It follows from the shares and the table, by a formula with squares and products. That makes the model curved." },
    { text: "The number of funds that are used", role: "derived", why: "It can be counted afterwards. A rule such as “at most three funds” would need a yes or no for each." },
    { text: "The expected return of bonds", role: "data", why: "An estimate that goes in. The model believes it completely." },
    { text: "A safe portfolio", role: "vague", why: "Safe against what: a bad year, inflation, a crash of all funds at once? Standard deviation answers only the first, and only roughly." },
  ],
  labels: { b: "bonds", v: "value", g: "growth", t: "technology" },
  data: DATA,
  value: { label: "Standard deviation", show: (value) => percent(value, 2), goal: "min" },
  optimum: ({ target, cap }) => {
    const mix = solvePortfolio(target, cap);
    return mix && { x: Object.fromEntries(KEYS.map((key, i) => [key, 100 * mix.weights[i]])), value: mix.deviation };
  },
  hand: {
    about: "Set the share of each stock fund in percent. The rest goes into bonds.",
    knobs: () => KEYS.slice(1).map((name, i) => ({ name, label: ["Value stocks", "Growth stocks", "Technology"][i], max: 100, step: 1, unit: "%", start: [100, 0, 0][i] })),
    complete: ({ v, g, t }) => ({ b: 100 - v - g - t, v, g, t }),
    judge: (plan, { target, cap }) => {
      const w = shares(plan);
      const over = KEYS.filter((_, i) => w[i] > cap + 1e-9);
      return {
        value: swing(w),
        limits: [
          { name: "Money in stocks", used: 100 - plan.b, of: 100, unit: "%", bar: true, broken: plan.b < -1e-6 ? `The stock funds get ${percent(1 - w[0], 0)} of the money. There is only 100%, so ${percent(-w[0], 0)} would have to be borrowed.` : null },
          { name: "Expected return", used: 100 * earns(w), of: 100 * target, unit: "%", broken: earns(w) < target - 1e-6 ? `The mix is expected to earn ${percent(earns(w), 2)}, and ${percent(target, 0)} are needed.` : null },
          ...(over.length ? [{ name: "Largest share", used: 100 * Math.max(...w), of: 100 * cap, broken: `No fund may have more than ${percent(cap, 0)}.` }] : []),
        ],
      };
    },
    watch: (plan) => [
      { label: "Bonds", value: percent(plan.b / 100) },
      { label: "Expected return", value: percent(earns(shares(plan)), 2) },
      { label: "Standard deviation", value: percent(swing(shares(plan)), 2) },
    ],
    tries: [
      "The figure opens with everything in value stocks. That earns 11% and swings by 18.71%.",
      "Set value stocks to 60 and growth to 20, so 20% go to bonds. The return falls a little below 11%, and the swing falls by about a quarter.",
      "Put some money into technology, the fund that swings the most. The best mix has 17% of it, and it swings less than bonds alone.",
    ],
  },
  challenges: [
    {
      name: "A higher target",
      news: "“Could we have 14% a year?”",
      change: { target: 0.14 },
      why: (before, after) => `Yes, for a swing of ${percent(after.value!, 2)} instead of ${percent(before.value!, 2)}. Bonds nearly disappear. Three points more return cost about half as much swing again, and the next three would cost more than that.`,
    },
    {
      name: "At most 30% in each",
      news: "“The rules of the endowment say that no fund may have more than 30%.”",
      change: { cap: 0.3 },
      why: (before, after) => `Bonds have to go down from ${percent(before.x!.b / 100)} to 30%, and riskier funds take the money. The mix now earns more than asked and swings by ${percent(after.value!, 2)}. A rule that was made for safety has made the mix riskier. It protects against something else: against estimates that are wrong.`,
    },
    {
      name: "Too much to ask",
      news: "“Then let us take 18% with that rule.”",
      change: { target: 0.18, cap: 0.3 },
      why: () => `No mix does that. With at most 30% in each fund, the most that can be expected is ${percent(highestReturn(0.3), 1)}: the three best funds at their limit, and the rest in bonds. The solver calls this infeasible. For Sasha it means that the rule and the wish do not fit together.`,
    },
  ],
};

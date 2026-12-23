import { fixed, number } from "../../format.ts";
import { CHANNELS, marginal, splitBudget } from "../ad-budget.ts";
import type { Study } from "../study.ts";

const NAMES = ["Search", "Social media", "Television"];
const KEYS = ["s", "m", "t"];
const DATA = { budget: 200, scale: [1, 1, 1] };
type Data = typeof DATA;
const channels = ({ scale }: Data) => CHANNELS.map((channel, i) => ({ ...channel, a: channel.a * scale[i] }));
const orders = (value: number) => `${number(Math.round(value))} orders`;

export const advertising: Study<Data> = {
  title: "How should we split the advertising budget?",
  message: {
    from: "Mika, head of marketing at an online shop",
    parts: [
      { text: "I have 200 thousand USD for next quarter, and I have to split it over search, social media and television.", role: "decision", why: "The split is the decision. The 200 thousand are a limit, so this sentence does two jobs." },
      { text: "The first dollars in a channel bring in a lot, and later ones bring less and less.", role: "data", why: "The most important sentence. It says that the benefit is a curve. With straight lines, all the money would go to one channel." },
      { text: "Our analysts have fitted a curve to last year’s results of each channel.", role: "data", why: "Three known curves. They were fitted to what was spent last year, so far beyond those amounts they are a guess." },
      { text: "The agency says that we should put everything into social media, because a dollar there brings the most.", role: "aside", why: "True for the first dollar. It is an opinion about the answer, and we can test it." },
      { text: "I do not have to spend it all.", role: "limit", why: "It says “at most 200”, not “exactly 200”. Here it makes no difference, because more money always brings something." },
      { text: "What counts is the number of orders.", role: "goal", why: "One number for each split." },
    ],
  },
  names: [
    { text: "s, m, t: money for search, social media and television", role: "variable", why: "What Mika decides, in thousands of USD." },
    { text: "The orders that a channel brings", role: "derived", why: "It follows from the money through the curve of the channel." },
    { text: "The orders per dollar of a channel", role: "derived", why: "It changes with the money spent. Treating it as a fixed number is the mistake of the agency." },
    { text: "The curve of each channel", role: "data", why: "Two numbers for each channel, from the analysts." },
    { text: "Brand awareness", role: "vague", why: "It may be the true reason for television. As long as nobody measures it, the model does not know it, and the answer has to be read with that in mind." },
  ],
  labels: { s: "search", m: "social media", t: "television" },
  data: DATA,
  value: { label: "Orders", show: orders, goal: "max" },
  optimum: (data) => {
    const { spend, conversions } = splitBudget(data.budget, channels(data));
    return { x: Object.fromEntries(KEYS.map((key, i) => [key, spend[i]])), value: conversions };
  },
  hand: {
    about: "Split the money. Amounts are in thousands of USD.",
    knobs: ({ budget }) => KEYS.map((name, i) => ({ name, label: NAMES[i], max: budget, step: 1, unit: "thousand USD", start: [0, 200, 0][i] })),
    complete: (plan) => plan,
    judge: (plan, data) => {
      const used = KEYS.reduce((sum, key) => sum + plan[key], 0);
      return {
        value: channels(data).reduce((sum, { a, b }, i) => sum + a * Math.log(1 + b * plan[KEYS[i]]), 0),
        limits: [{ name: "The budget", used, of: data.budget, unit: "thousand USD", bar: true, broken: used > data.budget + 1e-9 ? `It spends ${number(used)} thousand USD and there are ${number(data.budget)}.` : null }],
      };
    },
    watch: (plan, data) => channels(data).map((channel, i) => ({ label: `Next 1,000 USD in ${NAMES[i].toLowerCase()}`, value: `${fixed(marginal(channel, plan[KEYS[i]]), 2)} orders` })),
    tries: [
      "The figure opens with the advice of the agency. The next 1,000 USD would bring almost six times as much in search.",
      "Take money from the channel where the next 1,000 USD bring the least, and give it to the one where they bring the most. Repeat.",
      "Stop when all three bring about the same. No further move helps then, and that is the best split.",
    ],
  },
  challenges: [
    {
      name: "Half the money",
      news: "“The budget is cut to 50 thousand.”",
      change: { budget: 50 },
      why: () => "Television gets nothing. Its first 1,000 USD would bring 1.5 orders, and in the other two channels the last ones still bring more. A small budget should not be spread over everything.",
    },
    {
      name: "Twice the money",
      news: "“And if we had 400?”",
      change: { budget: 400 },
      why: (before, after) => `Twice the money brings ${number(Math.round(100 * (after.value! / before.value! - 1)))}% more orders, not twice as many. Television gets the largest part of the new money, because its curve bends the latest.`,
    },
    {
      name: "Search gets worse",
      news: "“A competitor advertises in search now. We expect a quarter fewer orders from it.”",
      change: { scale: [0.75, 1, 1] },
      why: (before, after) => `Search loses ${number(Math.round(before.x!.s - after.x!.s))} thousand USD, and the other two share them. It is not dropped, because its first dollars are still worth more than the last ones elsewhere.`,
    },
  ],
};

/** Case study 9: how to split an advertising budget between three channels that all wear out. */

/** Spending x on a channel brings a · ln(1 + b x) conversions */
export const CHANNELS = [
  { name: "Channel 1", a: 120, b: 0.02 },
  { name: "Channel 2", a: 90, b: 0.05 },
  { name: "Channel 3", a: 150, b: 0.01 },
];

/** Conversions that one more unit of money brings when the channel already gets `spent` */
export function marginal({ a, b }: (typeof CHANNELS)[number], spent: number) {
  return (a * b) / (1 + b * spent);
}

/**
 * At the optimum every channel in use has the same marginal return, the price. Each price settles how much every
 * channel gets, so halve the range of prices until the total is the budget.
 */
export function splitBudget(budget: number, channels = CHANNELS) {
  const at = (price: number) => channels.map(({ a, b }) => Math.max(0, a / price - 1 / b));
  let [low, high] = [1e-4, 10];
  for (let i = 0; i < 60; i++) {
    const middle = (low + high) / 2;
    if (at(middle).reduce((x, y) => x + y) > budget) low = middle;
    else high = middle;
  }
  const price = (low + high) / 2;
  const spend = at(price);
  return { price, spend, conversions: channels.reduce((sum, { a, b }, i) => sum + a * Math.log(1 + b * spend[i]), 0) };
}

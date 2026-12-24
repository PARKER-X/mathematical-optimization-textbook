/** Two players with two moves each, and plans with two goals. */

export type Two = [first: number, second: number];

/** What the row player wins on average with the first row a part `p` of the time, for each move of the other */
export const winnings = (game: [Two, Two], p: number): Two => [p * game[0][0] + (1 - p) * game[1][0], p * game[0][1] + (1 - p) * game[1][1]];

/** The mix that wins the most even if the other player knows it, and that amount */
export function safestMix(game: [Two, Two]): { p: number; value: number } {
  const [[a, b], [c, d]] = game;
  const crossing = (d - c) / (a - b - c + d);
  return [0, 1, crossing]
    .filter((p) => p >= 0 && p <= 1)
    .map((p) => ({ p, value: Math.min(...winnings(game, p)) }))
    .reduce((best, one) => (one.value > best.value + 1e-12 ? one : best));
}

/** Both numbers should be small */
export type Plan = Two;

export const beats = (one: Plan, other: Plan) => one[0] <= other[0] && one[1] <= other[1] && (one[0] < other[0] || one[1] < other[1]);

/** The plans that no other plan beats, as indexes */
export const front = (plans: Plan[]): number[] => plans.flatMap((plan, i) => (plans.some((other) => beats(other, plan)) ? [] : [i]));

/** The plan with the lowest weighted sum */
export function byWeight(plans: Plan[], weight: number): number {
  const score = plans.map(([one, two]) => weight * one + (1 - weight) * two);
  return score.indexOf(Math.min(...score));
}

/** The lowest second number among the plans whose first number keeps the limit. The lower first number wins a tie. */
export function byLimit(plans: Plan[], limit: number): number | null {
  let best: number | null = null;
  plans.forEach((plan, i) => {
    if (plan[0] <= limit && (best === null || plan[1] < plans[best][1] || (plan[1] === plans[best][1] && plan[0] < plans[best][0]))) best = i;
  });
  return best;
}

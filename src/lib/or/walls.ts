/** Four ways to minimize a bowl in the plane when a round wall is in the way: penalty, learned price, barrier and straight models. */

type Pair = [x: number, y: number];

/** Minimize a(x − p)² + b(y − q)² inside the circle x² + y² ≤ r² */
export interface WalledBowl {
  wish: Pair;
  weights: Pair;
  radius: number;
}

export interface Round {
  at: Pair;
  /** What the method believes one unit of the limit is worth */
  price: number;
  /** Strength of the penalty or of the barrier; none for the last method */
  strength: number | null;
  /** Newton steps so far */
  work: number;
}

export type Method = "penalty" | "price" | "barrier" | "models";

const dot = (a: Pair, b: Pair) => a[0] * b[0] + a[1] * b[1];
const plus = (a: Pair, b: Pair, times = 1): Pair => [a[0] + times * b[0], a[1] + times * b[1]];

export function goalOf({ wish, weights }: WalledBowl) {
  return ([x, y]: Pair) => weights[0] * (x - wish[0]) ** 2 + weights[1] * (y - wish[1]) ** 2;
}
/** Positive outside the wall */
export function limitOf({ radius }: WalledBowl) {
  return (at: Pair) => dot(at, at) - radius ** 2;
}

interface Bent {
  value: number;
  slope: Pair;
  /** The matrix of second derivatives: xx, xy, yy */
  bend: [number, number, number];
}

function solve([xx, xy, yy]: Bent["bend"], [a, b]: Pair): Pair {
  const det = xx * yy - xy * xy;
  return [(yy * a - xy * b) / det, (xx * b - xy * a) / det];
}

/** Newton's method with halving. The function may be infinite where it is not allowed to go. */
function descend(f: (at: Pair) => Bent, start: Pair, enough = 1e-12): { at: Pair; steps: number } {
  let at = start;
  for (let steps = 0; steps < 100; steps++) {
    const now = f(at);
    const step = solve(now.bend, [-now.slope[0], -now.slope[1]]);
    if (-dot(now.slope, step) < enough) return { at, steps };
    let share = 1;
    while (share > 1e-12 && !(f(plus(at, step, share)).value <= now.value + 1e-4 * share * dot(now.slope, step))) share /= 2;
    if (share <= 1e-12) return { at, steps };
    at = plus(at, step, share);
  }
  return { at, steps: 100 };
}

/** Rounds of a method. `rate` is the factor by which the penalty grows, or the barrier shrinks, from round to round. */
export function approach(problem: WalledBowl, method: Method, start: Pair, rate = 10, rounds = 8): Round[] {
  const { wish, weights } = problem;
  const [goal, limit] = [goalOf(problem), limitOf(problem)];
  const slopeOf = ([x, y]: Pair): Pair => [2 * weights[0] * (x - wish[0]), 2 * weights[1] * (y - wish[1])];
  const outward = ([x, y]: Pair): Pair => [2 * x, 2 * y];
  /** The bowl plus a function h of the limit, given by its value and its first two derivatives */
  const withLimit = (h: (g: number) => [number, number, number]) => (at: Pair): Bent => {
    const [value, first, second] = h(limit(at));
    const n = outward(at);
    return {
      value: goal(at) + value,
      slope: plus(slopeOf(at), n, first),
      bend: [2 * weights[0] + 2 * first + second * n[0] * n[0], second * n[0] * n[1], 2 * weights[1] + 2 * first + second * n[1] * n[1]],
    };
  };
  const path: Round[] = [{ at: start, price: 0, strength: null, work: 0 }];
  let [at, price, work] = [start, 0, 0];

  for (let round = 0; round < rounds; round++) {
    let strength: number | null = null;
    if (method === "models") {
      const bend: Bent["bend"] = [2 * weights[0] + 2 * price, 0, 2 * weights[1] + 2 * price];
      const [slope, n, g] = [slopeOf(at), outward(at), limit(at)];
      const free = solve(bend, [-slope[0], -slope[1]]);
      const along = solve(bend, n);
      const next = Math.max(0, (g + dot(n, free)) / Math.max(1e-300, dot(n, along)));
      const step = plus(free, along, -next);
      if (Math.hypot(...step) < 1e-10) break;
      // One number for goal and limit together decides how far to go
      const both = (one: Pair) => goal(one) + 2 * Math.max(next, 1) * Math.max(0, limit(one));
      let share = 1;
      while (share > 1e-6 && both(plus(at, step, share)) > both(at)) share /= 2;
      at = plus(at, step, share);
      price = next;
      work += 1;
    } else if (method === "barrier") {
      strength = rate ** (1 - round);
      if (strength < 1e-7) break; // Closer to the wall, the numbers of a computer are too coarse
      const mu = strength;
      const end = descend(withLimit((g) => (g < 0 ? [-mu * Math.log(-g), -mu / g, mu / (g * g)] : [Infinity, 0, 0])), at, 1e-6 * Math.min(1, mu));
      at = end.at;
      work += end.steps;
      price = -mu / limit(at);
    } else {
      strength = method === "penalty" ? rate ** (round - 1) : 1;
      const [rho, old] = [strength, method === "penalty" ? 0 : price];
      const end = descend(
        withLimit((g) => (old + rho * g > 0 ? [((old + rho * g) ** 2 - old ** 2) / (2 * rho), old + rho * g, rho] : [-(old ** 2) / (2 * rho), 0, 0])),
        at,
      );
      at = end.at;
      work += end.steps;
      price = Math.max(0, old + rho * limit(at));
    }
    path.push({ at, price, strength, work });
  }
  return path;
}

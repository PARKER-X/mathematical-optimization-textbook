import { randomNumbers } from "../or/queue.ts";

export interface Rush {
  orders: number;
  /** Average solve in seconds */
  solve: number;
  /** Web processes that solve, or workers */
  processes: number;
  /** Seconds after which the connection of a waiting customer is closed */
  patience: number;
}

export interface Solve {
  process: number;
  from: number;
  to: number;
  /** Whether the customer is still there to receive the plan */
  received: boolean;
}

export interface Outcome {
  solves: Solve[];
  /** Quick pages and how long each one took to start */
  quick: { at: number; wait: number }[];
  /** When the last plan is ready */
  end: number;
}

/** All orders come within this time, and a quick page is asked for at this pace. */
export const ARRIVING = 300;
export const QUICK_EVERY = 5;
const QUICK = 0.05;

/** The orders of one rush: when they come and how long each solve takes. A few take much longer than the others. */
export function orders({ orders: count, solve }: Rush, seed: number) {
  const random = randomNumbers(seed);
  return Array.from({ length: count }, () => ({ at: random() * ARRIVING, takes: -Math.log(1 - random()) * solve })).sort((a, b) => a.at - b.at);
}

/** Every process does one thing at a time, in the order in which the requests came. */
export function rush(setup: Rush, seed: number, design: "in the request" | "with a queue"): Outcome {
  const work = orders(setup, seed);
  const free = Array<number>(setup.processes).fill(0);
  const begin = (at: number, takes: number) => {
    const process = free.indexOf(Math.min(...free));
    const from = Math.max(at, free[process]);
    free[process] = from + takes;
    return { process, from, to: from + takes };
  };
  const solves: Solve[] = [];
  const quick: Outcome["quick"] = [];
  const queued = design === "with a queue";

  let next = 0;
  const startUntil = (time: number) => {
    for (; next < work.length && work[next].at <= time; next++) {
      const { at, takes } = work[next];
      const solve = begin(at, takes);
      solves.push({ ...solve, received: queued || solve.to - at <= setup.patience });
    }
  };
  for (let at = 0; at < ARRIVING; at += QUICK_EVERY) {
    startUntil(at);
    // With a queue, a web process that never solves anything answers the quick pages
    quick.push({ at, wait: queued ? 0 : begin(at, QUICK).from - at });
  }
  startUntil(ARRIVING);
  return { solves, quick, end: Math.max(0, ...solves.map(({ to }) => to)) };
}

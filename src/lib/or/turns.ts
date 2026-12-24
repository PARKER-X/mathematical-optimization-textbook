/** Several customers share a few workers. Who is next, and how long does everybody wait? */
export const RULES = { first: "first come, first served", turns: "take turns", cap: "take turns, and leave a worker free" };
export type TurnRule = keyof typeof RULES;

export interface Job { customer: number; arrives: number; minutes: number }
export interface Shift extends Job { worker: number; starts: number }

export const CUSTOMERS = ["Apex", "Bo", "Cy", "Dee"];

/** Apex sends many jobs at once. The others send one short job from time to time. */
export function morning(rush: number, minutes: number): Job[] {
  const small = [[1, 2], [2, 5], [3, 9], [1, 14], [2, 21], [3, 27]].map(([customer, arrives]) => ({ customer, arrives, minutes: 1 }));
  return [...Array.from({ length: rush }, () => ({ customer: 0, arrives: 0, minutes })), ...small].sort((a, b) => a.arrives - b.arrives);
}

export function plan(jobs: Job[], workers: number, rule: TurnRule): Shift[] {
  const free = Array.from({ length: workers }, () => 0);
  const waiting = [...jobs];
  const done: Shift[] = [];
  const most = rule === "cap" ? Math.max(1, workers - 1) : workers;
  let now = 0;
  while (waiting.length) {
    const running = done.filter(({ starts, minutes }) => starts + minutes > now);
    const busy = CUSTOMERS.map((_, c) => running.filter(({ customer }) => customer === c).length);
    const ready = waiting.filter(({ arrives, customer }) => arrives <= now && busy[customer] < most);
    const worker = free.findIndex((time) => time <= now);
    if (worker < 0 || !ready.length) {
      const later = [...free, ...waiting.map(({ arrives }) => arrives)].filter((time) => time > now);
      now = Math.min(...later);
      continue;
    }
    const last = (c: number) => Math.max(-1, ...done.filter(({ customer }) => customer === c).map(({ starts }) => starts));
    if (rule !== "first") ready.sort((a, b) => busy[a.customer] - busy[b.customer] || last(a.customer) - last(b.customer) || a.arrives - b.arrives);
    const job = ready[0];
    waiting.splice(waiting.indexOf(job), 1);
    done.push({ ...job, worker, starts: now });
    free[worker] = now + job.minutes;
  }
  return done;
}

/** The mean and the longest wait before the start, for each customer. */
export const waits = (shifts: Shift[]) => CUSTOMERS.map((_, c) => {
  const mine = shifts.filter(({ customer }) => customer === c).map(({ starts, arrives }) => starts - arrives);
  return { mean: mine.reduce((sum, wait) => sum + wait, 0) / mine.length, longest: Math.max(...mine) };
});

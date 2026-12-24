/** Jobs one after the other on one machine: four goals, and the rule that is best for each. */

export interface Job {
  name: string;
  length: number;
  weight: number;
  due: number;
}

export type Goal = "ends" | "weighted" | "delay" | "late";

export interface Turn {
  job: Job;
  start: number;
  end: number;
}

export function turns(order: Job[]): Turn[] {
  let now = 0;
  return order.map((job) => ({ job, start: now, end: (now += job.length) }));
}

/** All four goals are better when they are smaller. */
export function value(order: Job[], goal: Goal): number {
  const all = turns(order);
  switch (goal) {
    case "ends": return all.reduce((sum, { end }) => sum + end, 0);
    case "weighted": return all.reduce((sum, { job, end }) => sum + job.weight * end, 0);
    case "delay": return Math.max(...all.map(({ job, end }) => end - job.due));
    case "late": return all.filter(({ job, end }) => end > job.due).length;
  }
}

/** The best order for a goal, from a rule and without a search */
export function byRule(jobs: Job[], goal: Goal): Job[] {
  const by = (key: (job: Job) => number) => [...jobs].sort((a, b) => key(a) - key(b));
  if (goal === "ends") return by((job) => job.length);
  if (goal === "weighted") return by((job) => job.length / job.weight);
  if (goal === "delay") return by((job) => job.due);
  // Take the jobs by due date. If one is late, move the longest one so far to the end.
  const [kept, dropped]: Job[][] = [[], []];
  for (const job of by((one) => one.due)) {
    kept.push(job);
    if (kept.reduce((sum, { length }) => sum + length, 0) <= job.due) continue;
    const longest = kept.reduce((most, one) => (one.length > most.length ? one : most));
    kept.splice(kept.indexOf(longest), 1);
    dropped.push(longest);
  }
  return [...kept, ...dropped];
}

/** The order after the job at this place and the one after it changed places */
export function swapped(order: Job[], place: number): Job[] {
  const next = [...order];
  [next[place], next[place + 1]] = [next[place + 1], next[place]];
  return next;
}

/** The rules of jobs.py in code/end-to-end-optimization-saas-project/opt_saas, for the pictures of that chapter. */

export const LEASE = 30;
export const ATTEMPTS = 3;

export type State = "waiting" | "running" | "done" | "failed";

export interface Job {
  id: number;
  key: string;
  state: State;
  attempt: number;
  leaseUntil: number | null;
  answer: string | null;
  problem: string | null;
  /** False only when the queue is kept apart from the table and the job never got into it */
  queued: boolean;
}

/** Rules that can be switched off to see what they are for */
export interface Rules {
  keys: boolean;
  leases: boolean;
  attemptCheck: boolean;
  attemptLimit: boolean;
}

export const ALL_RULES: Rules = { keys: true, leases: true, attemptCheck: true, attemptLimit: true };

export class JobTable {
  jobs: Job[] = [];
  private rules: Rules;

  constructor(rules: Partial<Rules> = {}) {
    this.rules = { ...ALL_RULES, ...rules };
  }

  submit(key: string, queued = true): Job {
    const same = this.rules.keys && this.jobs.find((job) => job.key === key);
    if (same) return same;
    const job: Job = { id: this.jobs.length + 1, key, state: "waiting", attempt: 0, leaseUntil: null, answer: null, problem: null, queued };
    this.jobs.push(job);
    return job;
  }

  claim(now: number): Job | null {
    const limit = this.rules.attemptLimit ? ATTEMPTS : Infinity;
    const silent = (job: Job) => this.rules.leases && job.state === "running" && job.leaseUntil! < now;
    for (const job of this.jobs) {
      if (silent(job) && job.attempt >= limit) Object.assign(job, { state: "failed", problem: "every attempt went silent" });
    }
    const job = this.jobs.find((one) => one.queued && one.attempt < limit && (one.state === "waiting" || silent(one)));
    if (!job) return null;
    Object.assign(job, { state: "running", attempt: job.attempt + 1, leaseUntil: now + LEASE });
    return job;
  }

  renew(id: number, attempt: number, now: number) {
    return this.change(id, attempt, { leaseUntil: now + LEASE });
  }

  finish(id: number, attempt: number, answer: string) {
    return this.change(id, attempt, { state: "done", answer });
  }

  fail(id: number, attempt: number, problem: string, tryAgain: boolean) {
    const again = tryAgain && (!this.rules.attemptLimit || attempt < ATTEMPTS);
    return this.change(id, attempt, { state: again ? "waiting" : "failed", problem });
  }

  private change(id: number, attempt: number, change: Partial<Job>) {
    const job = this.jobs[id - 1];
    if (this.rules.attemptCheck && (job.attempt !== attempt || job.state !== "running")) return false;
    Object.assign(job, change);
    return true;
  }
}

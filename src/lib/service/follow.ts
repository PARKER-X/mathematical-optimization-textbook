import { type Job, JobTable, type Rules } from "./job-table.ts";

export const PLACES = ["Customer", "Web", "Job table", "Workers", "Solver"] as const;
export type Place = (typeof PLACES)[number];

/** What can go wrong, and the one rule of the service that takes care of it */
export const TROUBLES = {
  none: { name: "Nothing", rule: null },
  reply: { name: "The reply gets lost", rule: "Every request carries a key" },
  web: { name: "The web process dies", rule: "The job table is the queue" },
  database: { name: "The database is away", rule: "Reply only after saving" },
  worker: { name: "The worker dies", rule: "A claim runs out" },
  freeze: { name: "The worker freezes", rule: "Only the current attempt may report" },
  crash: { name: "The solver crashes every time", rule: "Three attempts, then stop" },
  endless: { name: "The solver never stops", rule: "The worker watches the clock" },
  wrong: { name: "The solver is wrong", rule: "Every plan is checked" },
} as const;
export type Trouble = keyof typeof TROUBLES;

export interface Step {
  /** Seconds since the customer pressed the button */
  at: number;
  from: Place;
  /** The same as `from` for something that happens in one place */
  to: Place;
  label: string;
  /** The message does not arrive, or the place stops */
  bad?: boolean;
  why: string;
  jobs: Job[];
}

export interface Story {
  steps: Step[];
  /** How it ends for the customer, in a few words */
  ending: string;
  good: boolean;
}

const RULE_OFF: Partial<Record<Trouble, Partial<Rules>>> = {
  reply: { keys: false },
  worker: { leases: false },
  freeze: { attemptCheck: false },
  crash: { attemptLimit: false },
};
/** Seconds the solver needs, seconds between two signs of life, and seconds until the worker stops the solver */
const SOLVE = 25;
const BEAT = 10;
const STOP = 40;

/** Plays one order through the service, with one trouble and with or without the rule against it. */
export function follow(trouble: Trouble, ruled: boolean): Story {
  const table = new JobTable(ruled ? {} : RULE_OFF[trouble]);
  const steps: Step[] = [];
  let now = 0;

  const tell = (from: Place, to: Place, label: string, why: string, bad = false) =>
    steps.push({ at: now, from, to, label, why, bad, jobs: structuredClone(table.jobs) });
  const end = (ending: string, good: boolean): Story => ({ steps, ending, good });

  // 1. The order becomes a job
  const order = () => tell("Customer", "Web", "order", "The browser sends the order, with a key that belongs to this one click.");
  order();

  if (trouble === "database") {
    if (!ruled) {
      tell("Web", "Customer", "202", "The web process says “accepted” first and means to save right after.");
      tell("Web", "Job table", "save", "The database does not answer. The order was only in the memory of this process, and now it is gone.", true);
      now = 60;
      tell("Customer", "Web", "ready?", "The customer asks about a job that was promised and never existed.");
      return end("Accepted, then lost", false);
    }
    tell("Web", "Job table", "save", "The database does not answer, so nothing is saved.", true);
    tell("Web", "Customer", "503", "The web process has promised nothing yet, so it can say so: try again in a moment.");
    now = 5;
    tell("Customer", "Web", "order", "The browser sends the same request again, with the same key.");
  }

  const together = trouble !== "web" || ruled;
  let job = table.submit("monday", together);
  if (trouble === "web") {
    tell("Web", "Job table", "save", together ? "The order is saved as a job. Saving it is also what puts it in line." : "The order is saved. The line is kept in another system, and the job goes there next.");
    tell("Web", "Web", "dies", together ? "The process dies before it can reply. The job is safe." : "The process dies between the two. The job is saved, but it is in no line.", true);
    now = 5;
    tell("Customer", "Web", "order", "No reply came, so the browser asks again. Another copy of the web process answers.");
    job = table.submit("monday");
    tell("Web", "Job table", "save", "The key is already there, so this is the same job and no new one is made.");
  } else {
    tell("Web", "Job table", "save", "The order is saved as a job that waits. From here on it cannot get lost.");
  }
  if (trouble === "reply") {
    tell("Web", "Customer", "202", "The reply is lost on the way. The customer cannot know whether the order arrived.", true);
    now = 5;
    order();
    job = table.submit("monday");
    tell("Web", "Job table", "save", ruled ? "The key is already there, so the web process finds the first job and makes no second one." : "Nothing shows that this is the same click. A second job is made.");
  }
  tell("Web", "Customer", "202", `“Accepted as job ${job.id}.” The web process is free again after a few milliseconds and has nothing to remember.`);

  if (trouble === "crash") {
    table.submit("tuesday");
    tell("Web", "Job table", "save", "Another customer's order arrives and waits behind the first one.");
  }

  // 2. A worker has it solved
  const claim = (worker: string, why: string) => {
    const claimed = table.claim(now);
    tell("Workers", "Job table", claimed ? "claim" : "any job?", `Worker ${worker} ${why}`, !claimed);
    return claimed;
  };
  const start = () => tell("Workers", "Solver", "order", "The worker starts the solver in a process of its own and hands it the order.");
  /** Signs of life while the solver runs */
  const renew = (one: Job, attempt: number, until: number) => {
    while (now + BEAT < until) {
      now += BEAT;
      table.renew(one.id, attempt, now);
      tell("Workers", "Job table", "renew", `“Still working on it.” The claim now runs until second ${one.leaseUntil}.`);
    }
    now = until;
  };
  const complete = (one: Job, plan = `plan of attempt ${one.attempt}`) => {
    tell("Solver", "Workers", "plan", "The solver prints its plan and ends. Its memory is given back.");
    tell("Workers", "Workers", "check", "The worker puts the plan into every limit of the order. It keeps to all of them.");
    table.finish(one.id, one.attempt, plan);
    tell("Workers", "Job table", "finish", "The plan is saved and the job is done.");
  };
  const collect = (why = "The browser has been asking every few seconds. This time the plan is there.") => {
    now += 2;
    tell("Web", "Customer", "plan", why);
  };

  if (trouble === "web" && !ruled) {
    now = 10;
    claim("A", "looks in the line and finds nothing.");
    now = 3600;
    claim("A", "still finds nothing, an hour later. The customer keeps reading “waiting”.");
    return end("Waits for ever", false);
  }

  now += 1;

  if (trouble === "crash") {
    const tries = ruled ? 3 : 5;
    for (let i = 1; i <= tries; i++) {
      const mine = claim("A", `takes the oldest job. This is attempt ${i}.`)!;
      if (i === 1) start();
      now += 3;
      tell("Solver", "Workers", "crash", "The solver needs more memory than there is and is stopped by the operating system.", true);
      table.fail(mine.id, mine.attempt, "the solver stopped", true);
      tell("Workers", "Job table", "fail", mine.state === "waiting" ? "Another attempt might end differently, so the job goes back to waiting." : "Three attempts ended the same way. The job is given up, with the reason.");
      now += 1;
    }
    if (!ruled) {
      tell("Customer", "Web", "ready?", "It never ends. The oldest job goes first, so the other customer never gets a turn either.");
      return end("Everybody waits for ever", false);
    }
    const next = claim("A", "takes the next job, the order of the other customer.")!;
    start();
    renew(next, next.attempt, now + SOLVE);
    complete(next);
    collect("The first customer reads what went wrong. The other one gets a plan.");
    return end("One failed, one done", true);
  }

  const first = claim("A", "takes the oldest waiting job. The claim runs for 30 seconds unless it is renewed.")!;
  start();

  if (trouble === "worker") {
    renew(first, 1, now + 14);
    tell("Workers", "Workers", "A dies", "Worker A is switched off. It cannot tell anybody.", true);
    now += 5;
    claim("B", "asks for a job. This one is claimed, and nobody can see yet that A is gone.");
    if (!ruled) {
      now = 3600;
      claim("B", "asks again an hour later. The table still says “running”, and nothing will ever change that.");
      return end("Runs for ever", false);
    }
    now = first.leaseUntil! + 1;
    const second = claim("B", "asks again. The claim has run out without a sign of life, so B gets the job as attempt 2.")!;
    start();
    renew(second, 2, now + SOLVE);
    complete(second);
    collect();
    return end("Done, by another worker", true);
  }

  if (trouble === "freeze") {
    now += 4;
    tell("Workers", "Workers", "A freezes", "The machine of worker A stands still. A is not dead, but it does nothing and does not know it.", true);
    now = first.leaseUntil! + 1;
    const second = claim("B", "asks for a job. The claim of A has run out, so B gets it as attempt 2.")!;
    start();
    renew(second, 2, now + SOLVE);
    complete(second);
    collect();
    now += 5;
    tell("Workers", "Workers", "A wakes", "Worker A goes on where it stopped. It has a plan of its own and still believes that the job is its own.");
    const taken = table.finish(first.id, 1, "plan of attempt 1");
    tell("Workers", "Job table", "finish 1", taken ? "The table takes it. The plan that the customer already works with is replaced by another one." : "The table refuses. The job is done, and this report comes from an attempt that no longer counts.", !taken);
    now += 5;
    tell("Web", "Customer", "plan", taken ? "The customer opens the page again and finds a different plan." : "The customer opens the page again and finds the same plan.");
    return end(taken ? "The plan changes later" : "One plan, once", !taken);
  }

  if (trouble === "endless") {
    if (!ruled) {
      renew(first, 1, now + STOP + 1);
      now = 3600;
      table.renew(first.id, 1, now);
      tell("Workers", "Job table", "renew", "An hour later the worker is alive and says so. To the table all is well, but this worker is lost for everybody else.");
      return end("Runs for ever", false);
    }
    renew(first, 1, now + STOP);
    tell("Workers", "Solver", "stop", "The solver is 10 seconds past its own time limit of 30. The worker stops its process.");
    table.fail(first.id, 1, "the solver ran past its time limit", false);
    tell("Workers", "Job table", "fail", "The same order would only do the same again, so there is no second attempt.");
    const failed = now;
    collect("The customer reads that no plan came in time. The worker is free for the next job.");
    return end(`Failed after ${failed} seconds, and says so`, true);
  }

  if (trouble === "wrong") {
    renew(first, 1, now + SOLVE);
    tell("Solver", "Workers", "plan", "The solver says that 60 valves and no pumps are best. A mistake in the model let that through.");
    const hours = 2 * 60;
    if (ruled) {
      tell("Workers", "Workers", "check", `The worker counts again: 60 valves need ${hours} machining hours, and the order has 100.`, true);
      table.fail(first.id, 1, `the plan needs ${hours} of 100 machining hours`, false);
      tell("Workers", "Job table", "fail", "The plan is not saved. The reason is, and somebody who can fix the model is told.");
      collect("The customer reads that something went wrong. That is unpleasant, but no harm is done.");
      return end("No plan, and says so", true);
    }
    table.finish(first.id, 1, "60 valves, 0 pumps");
    tell("Workers", "Job table", "finish", "The plan is saved without another look.");
    collect(`The customer gets a plan that needs ${hours} machining hours and has 100.`);
    return end("An impossible plan", false);
  }

  renew(first, 1, now + SOLVE);
  complete(first);
  if (trouble === "reply" && !ruled) {
    now += 1;
    const second = claim("A", "takes the next job. It is the same order again.")!;
    start();
    renew(second, second.attempt, now + SOLVE);
    complete(second);
    collect("The customer gets a plan, later than needed. The work was done twice and may be billed twice.");
    return end("Two jobs for one order", false);
  }
  collect();
  return end("Done", true);
}

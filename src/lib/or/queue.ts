/** Queues with random arrivals: their long-run behavior from balance equations, and the same queue run event by event. */

export interface Queue {
  /** Arrivals per unit of time */
  arrivals: number;
  /** Customers one busy server finishes per unit of time */
  service: number;
  servers: number;
  /** The most customers that fit in, with those being served. Without it there is always room. */
  room?: number;
  /** How often one waiting customer gives up per unit of time. Without it everybody stays. */
  givesUp?: number;
}

export interface LongRun {
  /** The fraction of time with n customers present. Stops where the rest is negligible. */
  present: number[];
  /** Average number present, waiting and being served */
  inSystem: number;
  waiting: number;
  busy: number;
  /** The fraction of arrivals that find no room, and of admitted ones that give up */
  turnedAway: number;
  gaveUp: number;
  /** The fraction of admitted customers that cannot start at once */
  mustWait: number;
  /** Average time an admitted customer waits, also those who give up, and stays altogether */
  wait: number;
  stay: number;
}

const NEGLIGIBLE = 1e-13;
const MOST_STATES = 200_000;
/** How many of its latest changes a running queue remembers */
const TRAIL = 2000;

/** How fast customers leave when n are present, served or not. */
export function leavingRate({ service, servers, givesUp = 0 }: Queue, n: number) {
  return Math.min(n, servers) * service + Math.max(n - servers, 0) * givesUp;
}

/** Whether the queue settles down at all. It does if there is limited room, if people give up, or if the servers can keep up. */
export function settles({ arrivals, service, servers, room = Infinity, givesUp = 0 }: Queue) {
  return room < Infinity || givesUp > 0 || arrivals < servers * service;
}

/** What the queue does in the long run, or null if it grows without limit. */
export function longRun(queue: Queue): LongRun | null {
  const { arrivals, servers, room = Infinity } = queue;
  if (!settles(queue)) return null;

  // As many crossings from n up to n + 1 as back down: arrivals · p(n) = leavingRate(n + 1) · p(n + 1)
  let present = [1];
  let total = 1;
  for (let n = 0; n < room && n < MOST_STATES; n++) {
    const factor = arrivals / leavingRate(queue, n + 1);
    const next = present[n] * factor;
    // Beyond the servers each factor is at most this one, so what is left out is at most a geometric sum
    if (n >= servers && factor < 1 && next / (1 - factor) < NEGLIGIBLE * total) break;
    present.push(next);
    total += next;
    if (total > 1e200) {
      present = present.map((weight) => weight / total);
      total = 1;
    }
  }
  present = present.map((weight) => weight / total);

  const average = (of: (n: number) => number) => present.reduce((sum, p, n) => sum + p * of(n), 0);
  const turnedAway = room < Infinity ? present[room] ?? 0 : 0;
  const admitted = arrivals * (1 - turnedAway);
  const inSystem = average((n) => n);
  const waiting = average((n) => Math.max(n - servers, 0));
  return {
    present,
    inSystem,
    waiting,
    busy: average((n) => Math.min(n, servers)),
    turnedAway,
    gaveUp: ((queue.givesUp ?? 0) * waiting) / admitted,
    mustWait: average((n) => (n >= servers && n < room ? 1 : 0)) / (1 - turnedAway),
    wait: waiting / admitted,
    stay: inSystem / admitted,
  };
}

/** The fraction of customers who wait longer than `time` when nobody is turned away or gives up. */
export function waitsLonger(queue: Queue, time: number): number | null {
  const result = longRun({ ...queue, room: undefined, givesUp: undefined });
  return result && result.mustWait * Math.exp(-(queue.servers * queue.service - queue.arrivals) * time);
}

/** Random numbers between 0 and 1 that are the same for the same seed (mulberry32). */
export function randomNumbers(seed: number) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Random: exponential. Even: always the average. Erratic: mostly short and now and then very long, with the same average. */
export type Spread = "random" | "even" | "erratic";

function draw(rate: number, spread: Spread, random: () => number) {
  const exponential = () => -Math.log(1 - random()) / rate;
  if (spread === "even") return 1 / rate;
  if (spread === "random") return exponential();
  // Nine in ten take half the average, one in ten takes 5.5 times the average
  return exponential() * (random() < 0.9 ? 0.5 : 5.5);
}

/** What was counted while a queue ran. */
export interface Counts {
  time: number;
  /** Time with n customers present */
  timeWith: number[];
  arrived: number;
  /** Arrivals that found every server busy, or no room */
  foundBusy: number;
  turnedAway: number;
  gaveUp: number;
  /** Customers who finished waiting, by starting or giving up, and how long they waited in all */
  waited: number;
  waitingTime: number;
  /** Customers who left again, and how long they stayed in all */
  left: number;
  stayingTime: number;
}

/** A queue that runs event by event and counts what happens. It starts empty. First come, first served. */
export class RunningQueue {
  readonly counts: Counts = { time: 0, timeWith: [], arrived: 0, foundBusy: 0, turnedAway: 0, gaveUp: 0, waited: 0, waitingTime: 0, left: 0, stayingTime: 0 };
  /** The latest changes: from this time on, so many are present */
  trail: { time: number; present: number }[] = [{ time: 0, present: 0 }];

  private readonly queue: Queue;
  private readonly spread: { arrivals: Spread; service: Spread };
  private readonly random: () => number;
  private nextArrival: number;
  private served: { arrived: number; done: number }[] = [];
  private line: { arrived: number; until: number }[] = [];

  constructor(queue: Queue, seed: number, spread: { arrivals: Spread; service: Spread } = { arrivals: "random", service: "random" }) {
    this.queue = queue;
    this.spread = spread;
    this.random = randomNumbers(seed);
    this.nextArrival = draw(queue.arrivals, spread.arrivals, this.random);
  }

  get present() {
    return this.served.length + this.line.length;
  }

  /** Runs until this time. */
  advance(until: number) {
    const { counts, queue } = this;
    for (;;) {
      const done = first(this.served, (one) => one.done);
      const impatient = queue.givesUp ? first(this.line, (one) => one.until) : -1;
      const times = [this.nextArrival, done < 0 ? Infinity : this.served[done].done, impatient < 0 ? Infinity : this.line[impatient].until];
      const time = Math.min(...times);
      if (time > until) break;
      this.pass(time);

      if (time === times[1]) {
        const [customer] = this.served.splice(done, 1);
        this.leave(customer.arrived);
        const next = this.line.shift();
        if (next) this.start(next.arrived);
      } else if (time === times[2]) {
        const [customer] = this.line.splice(impatient, 1);
        counts.gaveUp++;
        this.finishWaiting(customer.arrived);
        this.leave(customer.arrived);
      } else {
        this.arrive();
      }
      this.trail.push({ time, present: this.present });
      if (this.trail.length > 2 * TRAIL) this.trail = this.trail.slice(-TRAIL);
    }
    this.pass(until);
  }

  private pass(time: number) {
    const { counts } = this;
    while (counts.timeWith.length <= this.present) counts.timeWith.push(0);
    counts.timeWith[this.present] += time - counts.time;
    counts.time = time;
  }

  private arrive() {
    const { counts, queue, random } = this;
    const now = counts.time;
    counts.arrived++;
    this.nextArrival = now + draw(queue.arrivals, this.spread.arrivals, random);
    const allBusy = this.served.length >= queue.servers;
    if (allBusy) counts.foundBusy++;
    if (this.present >= (queue.room ?? Infinity)) counts.turnedAway++;
    else if (allBusy) this.line.push({ arrived: now, until: queue.givesUp ? now + draw(queue.givesUp, "random", random) : Infinity });
    else this.start(now);
  }

  private start(arrived: number) {
    this.finishWaiting(arrived);
    this.served.push({ arrived, done: this.counts.time + draw(this.queue.service, this.spread.service, this.random) });
  }

  private finishWaiting(arrived: number) {
    this.counts.waited++;
    this.counts.waitingTime += this.counts.time - arrived;
  }

  private leave(arrived: number) {
    this.counts.left++;
    this.counts.stayingTime += this.counts.time - arrived;
  }
}

/** Where the smallest value is, or -1 if there is nothing. */
function first<Item>(items: Item[], of: (item: Item) => number) {
  let best = -1;
  items.forEach((item, i) => {
    if (best < 0 || of(item) < of(items[best])) best = i;
  });
  return best;
}

export type Order = "first" | "last" | "shortest";

export interface Visit {
  arrives: number;
  starts: number;
  leaves: number;
}

/** One server and customers who are known in advance. Who is being served is not interrupted. */
export function visits(customers: { arrives: number; takes: number }[], order: Order = "first"): Visit[] {
  const result: Visit[] = [];
  const open = customers.map((_, i) => i);
  let free = 0;
  while (open.length > 0) {
    const now = Math.max(free, Math.min(...open.map((i) => customers[i].arrives)));
    const here = open.filter((i) => customers[i].arrives <= now);
    const rank = { first: (i: number) => customers[i].arrives, last: (i: number) => -customers[i].arrives, shortest: (i: number) => customers[i].takes }[order];
    const next = here.reduce((best, i) => (rank(i) < rank(best) ? i : best));
    free = now + customers[next].takes;
    result[next] = { arrives: customers[next].arrives, starts: now, leaves: free };
    open.splice(open.indexOf(next), 1);
  }
  return result;
}

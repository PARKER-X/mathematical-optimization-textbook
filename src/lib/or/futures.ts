/** Machines are bought today, and the demand shows tomorrow. Which plan is best on average over several futures? */

/** For tables only, for chairs only, for both */
export type Machines = [tables: number, chairs: number, both: number];
export type Demand = [tables: number, chairs: number];

export interface Factory {
  /** USD per unit of each machine */
  prices: Machines;
  /** USD for each unit sold */
  earn: number;
  /** All futures have the same chance. */
  futures: Demand[];
}

export interface Result {
  /** Made on the machine for this product alone, and on the one for both */
  own: Demand;
  shared: Demand;
  profit: number;
}

/** What happens in one future. The machine for both helps where something is missing, tables first. */
export function inFuture({ prices, earn }: Factory, machines: Machines, demand: Demand): Result {
  const own = demand.map((wanted, i) => Math.min(wanted, machines[i])) as Demand;
  const tables = Math.min(machines[2], demand[0] - own[0]);
  const shared: Demand = [tables, Math.min(machines[2] - tables, demand[1] - own[1])];
  const sold = own[0] + own[1] + shared[0] + shared[1];
  return { own, shared, profit: earn * sold - prices.reduce((sum, price, i) => sum + price * machines[i], 0) };
}

export function average(factory: Factory, machines: Machines) {
  return factory.futures.reduce((sum, demand) => sum + inFuture(factory, machines, demand).profit, 0) / factory.futures.length;
}

/** The best plan whose sizes are multiples of `step`. If the demands are multiples of it too, no other plan is better. */
export function bestPlan(factory: Factory, step = 10): Machines {
  const most = Math.max(...factory.futures.flat(), 0);
  const both = Math.max(...factory.futures.map(([tables, chairs]) => tables + chairs), 0);
  let [best, value]: [Machines, number] = [[0, 0, 0], -Infinity];
  for (let shared = 0; shared <= both; shared += step)
    for (let tables = 0; tables <= most; tables += step)
      for (let chairs = 0; chairs <= most; chairs += step) {
        const now = average(factory, [tables, chairs, shared]);
        if (now > value + 1e-9) [best, value] = [[tables, chairs, shared], now];
      }
  return best;
}

/** The average profit if somebody told us the future before we buy */
export function withCrystalBall(factory: Factory) {
  return factory.futures.reduce((sum, demand) => sum + average({ ...factory, futures: [demand] }, bestPlan({ ...factory, futures: [demand] })), 0) / factory.futures.length;
}

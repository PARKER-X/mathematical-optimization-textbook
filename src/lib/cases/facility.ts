import { minCostFlow } from "../or/min-cost-flow.ts";

/** Case study 2: which warehouses to rent, and which of them serves which customer. */

const WAREHOUSES = [
  { name: "North", lease: 50000, capacity: 1200, freight: [4, 6, 9, 7] },
  { name: "South", lease: 42000, capacity: 1000, freight: [8, 5, 3, 6] },
  { name: "Central", lease: 48000, capacity: 1100, freight: [5, 4, 5, 4] },
];
const DEMAND = [400, 550, 350, 450];
/** What a unit costs that no open warehouse has room for */
export const OVERFLOW_FEE = 95;

export interface FacilityRequest {
  /** 1 is the demand of the chapter */
  demandScale: number;
  northLease: number;
  allowOverflow: boolean;
}

/** Solves the cheapest shipping plan for each of the seven choices of warehouses and keeps the cheapest choice. */
export function solveFacility({ demandScale, northLease, allowOverflow }: FacilityRequest) {
  const warehouses = WAREHOUSES.map((warehouse, i) => (i === 0 ? { ...warehouse, lease: northLease } : warehouse));
  const demand = DEMAND.map((units) => Math.round(units * demandScale));
  const totalDemand = demand.reduce((a, b) => a + b);
  const customers = demand.map((_, i) => `Customer ${i + 1}`);

  const plan = (open: typeof warehouses) => {
    const { flow, cost, unsent } = minCostFlow(
      [
        ...open.map(({ name, capacity }) => ({ from: "Supplier", to: name, cost: 0, capacity })),
        ...open.flatMap(({ name, freight }) => customers.map((to, i) => ({ from: name, to, cost: freight[i] }))),
      ],
      { Supplier: totalDemand, ...Object.fromEntries(customers.map((name, i) => [name, -demand[i]])) }
    );
    const lease = open.reduce((sum, warehouse) => sum + warehouse.lease, 0);
    return {
      lease,
      freight: cost,
      overflow: unsent,
      total: lease + cost + unsent * OVERFLOW_FEE,
      sites: warehouses.map(({ name, capacity }) => {
        const at = open.findIndex((warehouse) => warehouse.name === name);
        return { name, capacity, open: at >= 0, used: at >= 0 ? flow[at] : 0 };
      }),
    };
  };

  const plans = Array.from({ length: 7 }, (_, i) => plan(warehouses.filter((_, w) => (i + 1) & (1 << w))));
  const allowed = plans.filter(({ overflow }) => overflow === 0 || allowOverflow);
  return {
    totalDemand,
    /** Null if even all three warehouses together are too small */
    best: allowed.length ? allowed.reduce((a, b) => (b.total < a.total ? b : a)) : null,
    allOpen: plans[6],
  };
}

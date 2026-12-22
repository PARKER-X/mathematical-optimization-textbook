/** Case study 1: which products to run and how many of each, when starting a product costs money and machine time. */

export const MACHINES = ["CNC", "Heat treatment", "Assembly"];

interface Product {
  name: string;
  margin: number;
  setupFee: number;
  /** Hours on each machine per unit, and once for the setup */
  hours: number[];
  setupHours: number[];
  /** Fewest and most units if the product runs */
  batch: [number, number];
}

const PRODUCTS: Product[] = [
  { name: "Valves", margin: 40, setupFee: 200, hours: [2, 1, 1], setupHours: [4, 1, 1], batch: [10, 45] },
  { name: "Pumps", margin: 50, setupFee: 150, hours: [1, 1.5, 2], setupHours: [3, 1, 1], batch: [10, 40] },
  { name: "Manifolds", margin: 75, setupFee: 450, hours: [3, 2, 2.5], setupHours: [6, 2, 2], batch: [5, 25] },
];

export interface ProductionRequest {
  cncHours: number;
  manifoldSetupFee: number;
  valveMargin: number;
}

/** Tries every combination of products and batch sizes, so the answer is the true optimum. */
export function solveProduction({ cncHours, manifoldSetupFee, valveMargin }: ProductionRequest) {
  const capacity = [cncHours, 90, 100];
  const [valve, pump, manifold] = PRODUCTS;
  const products = [{ ...valve, margin: valveMargin }, pump, { ...manifold, setupFee: manifoldSetupFee }];
  const hoursFor = (units: number[]) =>
    MACHINES.map((_, machine) => products.reduce((sum, { hours, setupHours }, i) => sum + (units[i] ? setupHours[machine] + hours[machine] * units[i] : 0), 0));

  let best = { units: [0, 0, 0], profit: 0 };
  for (const manifolds of batches(products[2])) {
    for (const valves of batches(products[0])) {
      for (const pumps of batches(products[1])) {
        const units = [valves, pumps, manifolds];
        if (hoursFor(units).some((used, machine) => used > capacity[machine])) continue;
        const profit = products.reduce((sum, { margin, setupFee }, i) => sum + (units[i] ? margin * units[i] - setupFee : 0), 0);
        if (profit > best.profit) best = { units, profit };
      }
    }
  }
  return { ...best, products, used: hoursFor(best.units), capacity };
}

/** Not at all, or any size within the limits */
function batches({ batch: [fewest, most] }: Product) {
  return [0, ...Array.from({ length: most - fewest + 1 }, (_, i) => fewest + i)];
}

/** Project C: when to order and how much over four weeks, if an order takes a week to arrive. */

export const DEMAND = [120, 180, 150, 200];
const [SMALLEST_ORDER, LARGEST_ORDER] = [80, 400];
const UNIT_COST = 12;
const HOLDING_COST = 1.5;

export interface InventoryRequest {
  initialStock: number;
  safetyStock: number;
  orderFee: number;
}

export interface InventoryPlan {
  /** Placed in week 1 to 4. Each arrives a week later. */
  orders: number[];
  /** Stock at the end of week 1 to 4 */
  stock: number[];
  cost: number;
}

/**
 * Tries every choice of weeks to order in. A unit bought later is held for less time, so once those weeks are chosen,
 * each order should be the smallest one that the later weeks allow. Null if there is no plan.
 */
export function solveInventory({ initialStock, safetyStock, orderFee }: InventoryRequest): InventoryPlan | null {
  let best: InventoryPlan | null = null;
  for (let choice = 0; choice < 8; choice++) {
    // An order in week 4 would arrive too late
    const ordering = [0, 1, 2, 3].map((week) => week < 3 && Boolean(choice & (4 >> week)));
    const orders: number[] = [];
    const stock: number[] = [];
    let now = initialStock;
    for (let week = 0; week < 4; week++) {
      now += (orders[week - 1] ?? 0) - DEMAND[week];
      stock.push(now);
      orders.push(ordering[week] ? smallestOrder(week, now) : 0);
    }
    if (stock.some((units) => units < safetyStock) || orders.some((units) => units > LARGEST_ORDER)) continue;
    const cost = orders.reduce((sum, units) => sum + (units ? orderFee + UNIT_COST * units : 0), 0) + stock.reduce((sum, units) => sum + HOLDING_COST * units, 0);
    if (!best || cost < best.cost) best = { orders, stock, cost };

    function smallestOrder(week: number, left: number) {
      let [needed, later, most] = [SMALLEST_ORDER, safetyStock - left, 0];
      for (let next = week + 1; next < 4; next++) {
        later += DEMAND[next];
        needed = Math.max(needed, later - most);
        if (ordering[next]) most += LARGEST_ORDER;
      }
      return needed;
    }
  }
  return best;
}

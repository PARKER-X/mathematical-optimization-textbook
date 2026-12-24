/** A shop with one product: customers take goods every day, and an order goes out when the stock is low. */

import { randomNumbers } from "./queue.ts";

export interface Shop {
  /** Sold per day on average, and its standard deviation */
  demand: number;
  spread: number;
  /** Days from order to delivery on average, and its standard deviation */
  wait: number;
  waitSpread: number;
  days: number;
  /** USD per order, per unit in stock and day, and per unit that a customer has to wait for */
  perOrder: number;
  perUnitDay: number;
  perMissing: number;
}

export interface Year {
  /** Stock at the end of each day, from day 0. Below zero, customers are waiting. */
  stock: number[];
  orders: number;
  /** Rounds from one delivery to the next, and how many of them ended without an empty shelf */
  rounds: number;
  goodRounds: number;
  sold: number;
  missing: number;
  cost: { orders: number; holding: number; missing: number; total: number };
}

/** Whenever stock plus open orders is at `level` or below, order `amount`. */
export function runShop(shop: Shop, amount: number, level: number, seed = 1): Year {
  const random = randomNumbers(seed);
  const normal = () => Math.sqrt(-2 * Math.log(1 - random())) * Math.cos(2 * Math.PI * random());
  const stock = [amount];
  const coming: { day: number; amount: number }[] = [];
  let [now, orders, rounds, goodRounds, sold, missing, held] = [amount, 0, 0, 0, 0, 0, 0];
  let emptied = false;
  for (let day = 1; day <= shop.days; day++) {
    // Both draws every day, so that a change of the policy does not change the customers
    const [noise, delay] = [normal(), normal()];
    const wanted = Math.max(0, Math.round(shop.demand + shop.spread * noise));
    const short = Math.max(0, wanted - Math.max(0, now));
    held += Math.max(0, now) - (wanted - short) / 2;
    missing += short;
    if (short > 0) emptied = true;
    sold += wanted;
    now -= wanted;
    // Trucks arrive in the evening, so a delivery that takes 4 days has to last for 4 days
    for (let i = coming.length - 1; i >= 0; i--) {
      if (coming[i].day > day) continue;
      now += coming[i].amount;
      coming.splice(i, 1);
      rounds += 1;
      if (!emptied) goodRounds += 1;
      emptied = false;
    }
    stock.push(now);
    while (now + coming.reduce((sum, one) => sum + one.amount, 0) <= level) {
      coming.push({ day: day + Math.max(1, Math.round(shop.wait + shop.waitSpread * delay)), amount });
      orders += 1;
    }
  }
  const cost = { orders: orders * shop.perOrder, holding: held * shop.perUnitDay, missing: missing * shop.perMissing };
  return { stock, orders, rounds, goodRounds, sold, missing, cost: { ...cost, total: cost.orders + cost.holding + cost.missing } };
}

/** The order size with the lowest cost of ordering and holding, if demand is steady */
export function bestAmount({ demand, perOrder, perUnitDay }: Shop) {
  return Math.sqrt((2 * perOrder * demand) / perUnitDay);
}

import type { Job } from "./api.ts";

/** Six gates. A new list starts with this, so that the first screen shows what the product does. */
export const SIX_GATES: Job = {
  unit: "in",
  blade: 8,
  pieces: [
    { name: "Post", length: 81 * 64, quantity: 6 },
    { name: "Top rail", length: 54.75 * 64, quantity: 6 },
    { name: "Bottom rail", length: 44.25 * 64, quantity: 6 },
    { name: "Brace", length: 34.25 * 64, quantity: 12 },
    { name: "Foot", length: 11.25 * 64, quantity: 12 },
  ],
  bars: [
    { name: "New bar", length: 240 * 64, price: 6400, available: null },
    { name: "Offcut", length: 71.5 * 64, price: 0, available: 3 },
  ],
};

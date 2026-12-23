/** Models that end in each of the ways a solver can end. tests/solver/read.test.ts checks that they still do. */

const FIVE = "12223x1 + 12224x2 + 36674x3 + 61119x4 + 85569x5";

export const PRESETS = [
  { label: "Whole units", text: "max 5x1 + 4x2; labour: x1 + x2 <= 4.5; steel: 2x1 + x2 <= 7.2; whole x1, x2" },
  { label: "No plan possible", text: "min 3x1 + 2x2; storage: x1 + x2 <= 4; heavy goods: x1 <= 2; orders: x1 + 2x2 >= 9" },
  { label: "Limit forgotten", text: "max 40x1 + 30x2; at least as many tables: x1 - x2 <= 0" },
  // 89,643,481 is the largest number that these five cannot make (Aardal and Lenstra give such instances)
  { label: "Too hard", text: `max x1; parcel weights: ${FIVE} = 89643481; whole x1, x2, x3, x4, x5` },
  { label: "Good enough", text: `max ${FIVE}; parcel weights: ${FIVE} <= 89643481; whole x1, x2, x3, x4, x5` },
];

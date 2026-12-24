/** How far is a slope from a difference of two values? And why does a smaller step not always help? */

export const CURVES = {
  waves: { name: "0.12x² + 1.1 cos(1.6x) + 0.15x + 1.5", f: (x: number) => 0.12 * x * x + 1.1 * Math.cos(1.6 * x) + 0.15 * x + 1.5, slope: (x: number) => 0.24 * x - 1.76 * Math.sin(1.6 * x) + 0.15 },
  growth: { name: "eˣ", f: Math.exp, slope: Math.exp },
  big: { name: "1,000,000 + eˣ", f: (x: number) => 1e6 + Math.exp(x), slope: Math.exp },
};
export type CurveName = keyof typeof CURVES;

/** The slope from two values: one of them at x, or both at the same distance from it. */
export function difference(f: (x: number) => number, x: number, h: number, sides: 1 | 2) {
  return sides === 1 ? (f(x + h) - f(x)) / h : (f(x + h) - f(x - h)) / (2 * h);
}

const QUARTERS = [1, 1.7782794100389228, 3.1622776601683795, 5.623413251903491];
/** Ten to a power in quarter steps. The operator ** may differ in the last digit from one computer to the next, and here that would show. */
export function tenTo(exponent: number) {
  const whole = Math.floor(exponent);
  return Number(`1e${whole}`) * QUARTERS[Math.round((exponent - whole) * 4)];
}

/** Base-10 logarithm of the relative error. An error of 0 counts as 1e-16, the last digit of a computer number. */
export function digitsLost(name: CurveName, x: number, exponent: number, sides: 1 | 2) {
  const { f, slope } = CURVES[name];
  const error = Math.abs(difference(f, x, tenTo(exponent), sides) / slope(x) - 1);
  return Math.log10(Math.max(error, 1e-16));
}

/** The digits that two numbers share from the left, and what is left of each. */
export function sharedDigits(a: number, b: number) {
  const [one, two] = [a, b].map((value) => value.toPrecision(17));
  let i = 0;
  while (i < one.length && one[i] === two[i]) i++;
  return { same: one.slice(0, i), one: one.slice(i), two: two.slice(i) };
}

import type { Unit } from "./api.ts";

/** People write 45 1/2, the server counts in whole steps. This is the only place that knows both. */
const STEPS: Record<Unit, number> = { in: 64, mm: 10 };

/** Reads 45.5, 45 1/2, 3/8, 20' or 6' 3 1/2". Gives null if it is no length or finer than one step. */
export function readLength(text: string, unit: Unit): number | null {
  let rest = text.trim().replace(/’/g, "'").replace(/\s*("|”|in|mm)$/, "").replace(/-(?=\d+\/)/, " ");
  let value = 0;
  const feet = unit === "in" && /^(\d+)\s*'\s*/.exec(rest);
  if (feet) {
    value = 12 * Number(feet[1]);
    rest = rest.slice(feet[0].length);
  }
  const inches = /^(\d+(?:[.,]\d+)?)?(?:(?:^|\s+)(\d+)\/(\d+))?$/.exec(rest);
  if (!inches) return null;
  const [, number = "0", top = "0", bottom = "1"] = inches;
  value += Number(number.replace(",", ".")) + Number(top) / Number(bottom);
  const steps = Math.round(value * STEPS[unit]);
  return steps > 0 && Math.abs(value * STEPS[unit] - steps) < 1e-6 ? steps : null;
}

export function writeLength(steps: number, unit: Unit): string {
  if (unit === "mm") return String(steps / STEPS.mm);
  const whole = Math.floor(steps / STEPS.in);
  let [top, bottom] = [steps % STEPS.in, STEPS.in];
  while (top > 0 && top % 2 === 0) [top, bottom] = [top / 2, bottom / 2];
  return top === 0 ? String(whole) : `${whole || ""} ${top}/${bottom}`.trim();
}

export function readPrice(text: string): number | null {
  const cents = Number(text.trim().replace(",", ".") || NaN) * 100;
  return cents >= 0 && Math.abs(cents - Math.round(cents)) < 1e-6 ? Math.round(cents) : null;
}

export const writePrice = (cents: number) => (cents / 100).toFixed(2);

export function readCount(text: string): number | null {
  return /^\s*\d+\s*$/.test(text) ? Number(text) : null;
}

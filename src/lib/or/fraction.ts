/** Exact fractions: a tableau can show 2/3 instead of 0.6666666667, and zero is really zero. */

export type Numeric = number | string | bigint | Fraction;

export class Fraction {
  /** In lowest terms, with the sign on the numerator. */
  readonly num: bigint;
  readonly den: bigint;

  constructor(num: bigint, den: bigint = 1n) {
    if (den === 0n) throw new RangeError("A fraction cannot be divided by zero");
    const common = den < 0n ? -gcd(num, den) : gcd(num, den);
    this.num = num / common;
    this.den = den / common;
  }

  /** Reads 7.2 as 36/5, which is what someone who types 7.2 means. Also reads "2/3" and "1.5". */
  static of(value: Numeric): Fraction {
    if (value instanceof Fraction) return value;
    if (typeof value === "bigint") return new Fraction(value);
    const [top, bottom, ...rest] = String(value).split("/").map(decimal);
    if (!top || bottom === null || rest.length > 0) throw new RangeError(`${value} is not a number`);
    return bottom ? top.over(bottom) : top;
  }

  plus(other: Numeric) {
    const { num, den } = Fraction.of(other);
    return new Fraction(this.num * den + num * this.den, this.den * den);
  }

  minus(other: Numeric) {
    return this.plus(Fraction.of(other).negated());
  }

  times(other: Numeric) {
    const { num, den } = Fraction.of(other);
    return new Fraction(this.num * num, this.den * den);
  }

  over(other: Numeric) {
    const { num, den } = Fraction.of(other);
    return new Fraction(this.num * den, this.den * num);
  }

  negated() {
    return new Fraction(-this.num, this.den);
  }

  abs() {
    return this.num < 0n ? this.negated() : this;
  }

  /** Negative, zero or positive, as this is smaller than, equal to or larger than the other. */
  compare(other: Numeric): number {
    return this.minus(other).sign;
  }

  equals(other: Numeric) {
    return this.compare(other) === 0;
  }

  get sign(): -1 | 0 | 1 {
    return this.num < 0n ? -1 : this.num > 0n ? 1 : 0;
  }

  get isInteger() {
    return this.den === 1n;
  }

  floor() {
    const whole = this.num / this.den; // rounds toward zero
    return new Fraction(this.num < 0n && !this.isInteger ? whole - 1n : whole);
  }

  ceil() {
    return this.negated().floor().negated();
  }

  toNumber() {
    // Beyond about 1000 bits both parts would become Infinity, so drop the digits that cannot matter
    const bits = Math.max(this.num.toString(16).length, this.den.toString(16).length) * 4;
    const drop = BigInt(Math.max(0, bits - 1000));
    return Number(this.num >> drop) / Number(this.den >> drop);
  }

  /** "2/3", or "5" for a whole number. */
  toString() {
    return this.isInteger ? `${this.num}` : `${this.num}/${this.den}`;
  }

  /** Correctly rounded, halves away from zero: 20/3 gives "6.67" for two places. */
  toDecimal(places: number) {
    const scaled = this.abs().times(10n ** BigInt(places)).plus(HALF).floor().num;
    const digits = scaled.toString().padStart(places + 1, "0");
    const text = places === 0 ? digits : `${digits.slice(0, -places)}.${digits.slice(-places)}`;
    return this.sign < 0 && scaled !== 0n ? `-${text}` : text;
  }
}

export const ZERO = new Fraction(0n);
export const ONE = new Fraction(1n);
const HALF = new Fraction(1n, 2n);

export function sum(values: Fraction[]) {
  return values.reduce((total, value) => total.plus(value), ZERO);
}

/** The sum of a[i] times b[i]. */
export function dot(a: Fraction[], b: Fraction[]) {
  return sum(a.map((value, i) => value.times(b[i])));
}

function gcd(a: bigint, b: bigint): bigint {
  a = a < 0n ? -a : a;
  b = b < 0n ? -b : b;
  while (b) [a, b] = [b, a % b];
  return a;
}

function decimal(text: string): Fraction | null {
  const match = /^\s*([+-]?)(\d*)\.?(\d*)(?:e([+-]?\d+))?\s*$/i.exec(text);
  if (!match || match[2] + match[3] === "") return null;
  const [, sign, whole, part, exponent = "0"] = match;
  const digits = BigInt(`${whole}${part}`) * (sign === "-" ? -1n : 1n);
  const power = Number(exponent) - part.length;
  return power < 0 ? new Fraction(digits, 10n ** BigInt(-power)) : new Fraction(digits * 10n ** BigInt(power));
}

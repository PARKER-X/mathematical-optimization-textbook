import assert from "node:assert/strict";
import { test } from "node:test";
import { Fraction } from "../../src/lib/or/fraction.ts";
import { trusted } from "./trusted.ts";

const f = Fraction.of;

test("arithmetic agrees with Python's fractions", () => {
  for (const { a, b, ...expected } of trusted("fraction")) {
    const [x, y] = [f(a), f(b)];
    assert.equal(`${x.plus(y)}`, expected.sum);
    assert.equal(`${x.minus(y)}`, expected.difference);
    assert.equal(`${x.times(y)}`, expected.product);
    assert.equal(`${x.over(y)}`, expected.quotient);
    assert.equal(x.floor().toNumber(), expected.floor);
    assert.equal(x.ceil().toNumber(), expected.ceil);
    assert.equal(Math.sign(x.compare(y)), expected.order);
    assert.equal(x.toNumber(), expected.float);
  }
});

test("numbers are read as written, not as the computer stores them", () => {
  const written: [number | string, string][] = [
    [7.2, "36/5"], [0.1, "1/10"], [-0.5, "-1/2"], [1e-7, "1/10000000"], [1e21, `1${"0".repeat(21)}`],
    [-0, "0"], ["2/3", "2/3"], ["-4/6", "-2/3"], ["1.5/3", "1/2"], [".25", "1/4"], ["3.", "3"], [" 8 ", "8"],
  ];
  for (const [value, expected] of written) assert.equal(`${f(value)}`, expected);
});

test("what is not a number is refused", () => {
  for (const value of ["", " ", ".", "x", "1/", "/2", "1/2/3", "1,5", "1/0", NaN, Infinity]) {
    assert.throws(() => f(value), RangeError, `${value}`);
  }
  assert.throws(() => f(1).over(0), RangeError);
});

test("decimals are rounded correctly", () => {
  const rounded: [string, number, string][] = [
    ["20/3", 2, "6.67"], ["1/8", 2, "0.13"], ["-1/8", 2, "-0.13"], ["1/3", 0, "0"], ["-1/1000", 2, "0.00"],
    ["1005/1000", 2, "1.01"], ["99999/100000", 2, "1.00"], ["1/200", 2, "0.01"], ["12", 1, "12.0"],
  ];
  for (const [value, places, expected] of rounded) assert.equal(f(value).toDecimal(places), expected);
});

test("very long fractions still become ordinary numbers", () => {
  const huge = 10n ** 400n;
  assert.ok(Math.abs(new Fraction(2n * huge + 1n, 3n * huge).toNumber() - 2 / 3) < 1e-15);
  assert.equal(new Fraction(1n, huge).toNumber(), 0);
});

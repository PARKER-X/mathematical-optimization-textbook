import assert from "node:assert/strict";
import { test } from "node:test";
import { Fraction } from "../../src/lib/or/fraction.ts";
import { type LinearProgram, linearProgram, simplex } from "../../src/lib/or/simplex.ts";
import { shadowPrices, slope, valueCurve } from "../../src/lib/or/value-curve.ts";
import { close, program, trusted } from "./trusted.ts";

const valueAt = (problem: LinearProgram, row: number, rhs: Fraction) =>
  simplex({ ...problem, constraints: problem.constraints.map((c, i) => (i === row ? { ...c, rhs } : c)) }).value;

test("120 curves agree with HiGHS at nine places each, and bend one way only", () => {
  for (const one of trusted("curve")) {
    const problem = program(one);
    const points = valueCurve(problem, one.row, -10, 30)!;
    one.values.forEach((expected, k) => {
      const at = Fraction.of(-10 + 5 * k);
      const i = points.findIndex((point, n) => point.at.compare(at) <= 0 && points[n + 1]?.at.compare(at) >= 0);
      const only = points.length === 1 && points[0].at.equals(at) ? points[0].value : null;
      const value = i < 0 ? only : points[i].value.plus(slope(points, i).times(at.minus(points[i].at)));
      assert.equal(value === null, expected === null, JSON.stringify(one));
      if (value && expected !== null) assert.ok(close(value.toNumber(), expected), JSON.stringify(one));
    });
    for (let i = 0; i + 2 < points.length; i++) {
      const bend = slope(points, i + 1).compare(slope(points, i));
      assert.ok(one.goal === "max" ? bend < 0 : bend > 0);
    }
  }
});

test("a shadow price holds exactly as far as it says", () => {
  for (const one of trusted("curve")) {
    const problem = program(one);
    const { row } = one;
    const here = problem.constraints[row].rhs;
    const value = simplex(problem).value!;
    const prices = shadowPrices(problem, row)!;
    for (const [piece, way] of [[prices.more, 1], [prices.less, -1]] as const) {
      if (piece === null) {
        assert.equal(valueAt(problem, row, here.plus(Fraction.of("1/1000").times(way))), null);
        continue;
      }
      const promised = (at: Fraction) => value.plus(piece.price.times(at.minus(here)));
      const end = piece.until ?? here.plus(100000 * way);
      for (const at of [end, here.plus(end).over(2)]) assert.ok(valueAt(problem, row, at)?.equals(promised(at)));
      if (piece.until) {
        const beyond = end.plus(Fraction.of("1/1000").times(way));
        assert.ok(!valueAt(problem, row, beyond)?.equals(promised(beyond)));
      }
    }
  }
});

test("the assembly hours of the sensitivity chapter", () => {
  const workshop = (hours: number) => linearProgram("max", [40, 50], [[[2, 1], "<=", 100], [[1, 2], "<=", hours]]);
  const points = valueCurve(workshop(80), 1, 0, 250)!;
  assert.deepEqual(points.map(({ at, value }) => `${at}: ${value}`), ["0: 0", "50: 2000", "200: 5000", "250: 5000"]);
  assert.deepEqual([0, 1, 2].map((i) => String(slope(points, i))), ["40", "20", "0"]);
  const inside = shadowPrices(workshop(80), 1)!;
  assert.deepEqual([`${inside.more!.price}`, `${inside.more!.until}`, `${inside.less!.until}`], ["20", "200", "50"]);
  const corner = shadowPrices(workshop(200), 1)!;
  assert.deepEqual([`${corner.less!.price}`, `${corner.more!.price}`, corner.more!.until], ["20", "0", null]);
});

test("curves with nothing on them", () => {
  assert.equal(valueCurve(linearProgram("max", [1, 0], [[[0, 1], "<=", 1]]), 0, 0, 5), null);
  assert.deepEqual(valueCurve(linearProgram("max", [1], [[[1], "<=", 1]]), 0, -5, -1), []);
  assert.equal(shadowPrices(linearProgram("max", [1], [[[1], "<=", -1]]), 0), null);
  // Only x1 = 2 is allowed, so the lower limit can go down for nothing but not up
  const { more, less } = shadowPrices(linearProgram("max", [1], [[[1], "<=", 2], [[1], ">=", 2]]), 1)!;
  assert.deepEqual([more, `${less!.price}`], [null, "0"]);
});

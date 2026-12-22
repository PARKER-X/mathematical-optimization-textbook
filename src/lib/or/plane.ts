import { dot, Fraction, ONE, ZERO } from "./fraction.ts";
import { type Constraint, isFeasible, type LinearProgram } from "./simplex.ts";

/** The feasible region of a problem with two variables, in exact coordinates. */

export type Point = Fraction[];

/** The corners of the region, in order around it. */
export function corners(problem: LinearProgram): Point[] {
  const edges: Pick<Constraint, "coefficients" | "rhs">[] = [
    ...problem.constraints,
    { coefficients: [ONE, ZERO], rhs: ZERO },
    { coefficients: [ZERO, ONE], rhs: ZERO },
  ];
  const found: Point[] = [];
  edges.forEach((a, i) =>
    edges.slice(i + 1).forEach((b) => {
      const point = crossing(a, b);
      if (point && isFeasible(problem, point) && !found.some((other) => same(other, point))) found.push(point);
    })
  );
  return aroundCenter(found);
}

/** The part of the region inside 0..width by 0..height: a polygon, a segment, a point or nothing. */
export function regionInside(problem: LinearProgram, width: Fraction, height: Fraction): Point[] {
  let shape: Point[] = [[ZERO, ZERO], [width, ZERO], [width, height], [ZERO, height]];
  for (const { coefficients, relation, rhs } of problem.constraints) {
    if (relation !== ">=") shape = cut(shape, coefficients, rhs);
    if (relation !== "<=") shape = cut(shape, coefficients.map((value) => value.negated()), rhs.negated());
  }
  return shape.filter((point, i) => shape.findIndex((other) => same(point, other)) === i);
}

/** Keeps the part of a polygon where coefficients · x <= rhs. */
function cut(shape: Point[], coefficients: Fraction[], rhs: Fraction): Point[] {
  return shape.flatMap((point, i) => {
    const next = shape[(i + 1) % shape.length];
    const room = rhs.minus(dot(coefficients, point));
    const nextRoom = rhs.minus(dot(coefficients, next));
    const kept = room.sign >= 0 ? [point] : [];
    if (room.sign * nextRoom.sign >= 0) return kept;
    const share = room.over(room.minus(nextRoom));
    return [...kept, point.map((value, axis) => value.plus(share.times(next[axis].minus(value))))];
  });
}

function crossing(a: Pick<Constraint, "coefficients" | "rhs">, b: Pick<Constraint, "coefficients" | "rhs">): Point | null {
  const [a1, a2] = a.coefficients;
  const [b1, b2] = b.coefficients;
  const determinant = a1.times(b2).minus(a2.times(b1));
  if (determinant.sign === 0) return null;
  return [
    a.rhs.times(b2).minus(a2.times(b.rhs)).over(determinant),
    a1.times(b.rhs).minus(a.rhs.times(b1)).over(determinant),
  ];
}

function same(a: Point, b: Point) {
  return a.every((value, axis) => value.equals(b[axis]));
}

function aroundCenter(points: Point[]): Point[] {
  const center = [0, 1].map((axis) => points.reduce((total, p) => total + p[axis].toNumber(), 0) / points.length);
  const angle = (p: Point) => Math.atan2(p[1].toNumber() - center[1], p[0].toNumber() - center[0]);
  return [...points].sort((a, b) => angle(a) - angle(b));
}

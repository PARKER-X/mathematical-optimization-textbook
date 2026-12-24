/** Methods for smooth functions, in ordinary decimal arithmetic. */

export type Vector = number[];

/** How long the next step is: a number, or a rule that looks at the point and its slope. */
export type StepSize = number | ((x: Vector, slope: Vector) => number);

/** Every point visited, from the start: each step goes against the gradient. */
export function gradientDescent(gradient: (x: Vector) => Vector, start: Vector, stepSize: StepSize, steps: number): Vector[] {
  const path = [start];
  for (let k = 0; k < steps; k++) {
    const x = path[k];
    const slope = gradient(x);
    const size = typeof stepSize === "number" ? stepSize : stepSize(x, slope);
    path.push(x.map((value, i) => value - size * slope[i]));
  }
  return path;
}

/** A rule for the step size: begin with `first` and halve until the function falls by a small part of what the slope promises. */
export function halving(f: (x: Vector) => number, first = 1, part = 1e-4): StepSize {
  return (x, slope) => {
    const promise = slope.reduce((total, value) => total + value * value, 0);
    let size = first;
    while (size > 1e-12 && f(x.map((value, i) => value - size * slope[i])) > f(x) - part * size * promise) size /= 2;
    return size;
  };
}

/** Gradient descent that also keeps the share `keep` of its last move. */
export function momentum(gradient: (x: Vector) => Vector, start: Vector, stepSize: number, keep: number, steps: number): Vector[] {
  const path = [start];
  for (let k = 0; k < steps; k++) {
    const [x, before] = [path[k], path[Math.max(0, k - 1)]];
    const slope = gradient(x);
    path.push(x.map((value, i) => value - stepSize * slope[i] + keep * (value - before[i])));
  }
  return path;
}

/** Every point visited, from the start: each step goes to the bottom of the parabola that fits the function here. */
export function newton(
  gradient: (x: Vector) => Vector,
  hessian: (x: Vector) => number[][],
  start: Vector,
  steps: number
): Vector[] {
  const path = [start];
  for (let k = 0; k < steps; k++) {
    const x = path[k];
    const move = solveLinearSystem(hessian(x), gradient(x));
    if (!move) break;
    path.push(x.map((value, i) => value - move[i]));
  }
  return path;
}

/**
 * The point closest to `target` with normal · x <= limit, and the multiplier of that constraint
 * when the squared distance is minimized: zero if the constraint is not needed.
 */
export function closestPoint(target: Vector, normal: Vector, limit: number): { x: Vector; multiplier: number } {
  const excess = normal.reduce((total, value, i) => total + value * target[i], -limit);
  if (excess <= 0) return { x: target, multiplier: 0 };
  const multiplier = (2 * excess) / normal.reduce((total, value) => total + value * value, 0);
  return { x: target.map((value, i) => value - (multiplier / 2) * normal[i]), multiplier };
}

/** Gaussian elimination with the largest pivot. Null if the matrix has no inverse. */
export function solveLinearSystem(matrix: number[][], rhs: Vector): Vector | null {
  const n = rhs.length;
  const rows = matrix.map((row, i) => [...row, rhs[i]]);
  for (let column = 0; column < n; column++) {
    let pivot = column;
    for (let row = column + 1; row < n; row++) {
      if (Math.abs(rows[row][column]) > Math.abs(rows[pivot][column])) pivot = row;
    }
    if (Math.abs(rows[pivot][column]) < 1e-12) return null;
    [rows[column], rows[pivot]] = [rows[pivot], rows[column]];
    const divisor = rows[column][column];
    rows[column] = rows[column].map((value) => value / divisor);
    for (let row = 0; row < n; row++) {
      const factor = rows[row][column];
      if (row === column || factor === 0) continue;
      rows[row] = rows[row].map((value, j) => value - factor * rows[column][j]);
    }
  }
  return rows.map((row) => row[n]);
}

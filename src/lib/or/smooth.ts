/** Methods for smooth functions, in ordinary decimal arithmetic. */

export type Vector = number[];

/** Every point visited, from the start: each step goes against the gradient. */
export function gradientDescent(gradient: (x: Vector) => Vector, start: Vector, stepSize: number, steps: number): Vector[] {
  const path = [start];
  for (let k = 0; k < steps; k++) {
    const x = path[k];
    const slope = gradient(x);
    path.push(x.map((value, i) => value - stepSize * slope[i]));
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

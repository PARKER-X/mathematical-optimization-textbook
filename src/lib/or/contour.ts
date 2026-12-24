/** Lines of equal value of a function of two variables, for drawing. */

export type Place = [x: number, y: number];

/**
 * Short pieces of the line f = level inside a rectangle. The rectangle is divided into squares. In each square the
 * function is taken to be even along the sides, so the line enters and leaves where the level lies between two corners.
 */
export function contour(f: (x: number, y: number) => number, level: number, [left, right]: [number, number], [bottom, top]: [number, number], squares = 48): [Place, Place][] {
  const at = (i: number, j: number): Place => [left + (i / squares) * (right - left), bottom + (j / squares) * (top - bottom)];
  const values = Array.from({ length: squares + 1 }, (_, i) => Array.from({ length: squares + 1 }, (_, j) => f(...at(i, j)) - level));
  const pieces: [Place, Place][] = [];
  for (let i = 0; i < squares; i++) {
    for (let j = 0; j < squares; j++) {
      const around: [number, number][] = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]];
      const crossings = around.flatMap(([a, b], k): Place[] => {
        const [c, d] = around[(k + 1) % 4];
        const [here, next] = [values[a][b], values[c][d]];
        if (here >= 0 === next >= 0) return [];
        const share = here / (here - next);
        const [p, q] = [at(a, b), at(c, d)];
        return [[p[0] + share * (q[0] - p[0]), p[1] + share * (q[1] - p[1])]];
      });
      for (let k = 0; k + 1 < crossings.length; k += 2) pieces.push([crossings[k], crossings[k + 1]]);
    }
  }
  return pieces;
}

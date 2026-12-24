/** Which walls push back, and how strongly, when something is pulled against them. In a plane. */

type Pair = [x: number, y: number];

/**
 * The pushes, none of them negative, against the pull along the normals of the walls, and the force that is left:
 * as small as possible. Nothing is left exactly if the point is in balance.
 */
export function balance(pull: Pair, normals: Pair[]): { pushes: number[]; left: Pair } {
  const none = normals.map(() => 0);
  const options: number[][] = [none];
  normals.forEach(([a, b], i) => {
    options.push(none.map((_, k) => (k === i ? (pull[0] * a + pull[1] * b) / (a * a + b * b) : 0)));
    normals.slice(i + 1).forEach(([c, d], more) => {
      const area = a * d - b * c;
      if (Math.abs(area) < 1e-12) return;
      const j = i + 1 + more;
      options.push(none.map((_, k) => (k === i ? (pull[0] * d - pull[1] * c) / area : k === j ? (a * pull[1] - b * pull[0]) / area : 0)));
    });
  });
  const results = options
    .filter((pushes) => pushes.every((push) => push >= -1e-12))
    .map((pushes) => ({
      pushes,
      left: normals.reduce(([x, y], [a, b], i): Pair => [x - pushes[i] * a, y - pushes[i] * b], pull),
    }));
  return results.reduce((best, one) => (Math.hypot(...one.left) < Math.hypot(...best.left) - 1e-12 ? one : best));
}

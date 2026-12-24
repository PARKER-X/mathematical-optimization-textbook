/** Corners, edges and faces of a region in space that is given by flat cuts, in ordinary decimal arithmetic. */

export type Triple = [number, number, number];

/** normal · x <= limit */
export interface Cut {
  normal: Triple;
  limit: number;
}

export interface Polyhedron {
  /** Each corner with the numbers of the cuts that it lies on */
  corners: { at: Triple; tight: number[] }[];
  /** Pairs of corners with a straight edge between them, and the cuts that the edge lies on */
  edges: { ends: [number, number]; cuts: number[] }[];
  /** For each cut that leaves a real face: its corners, in order around it */
  faces: { cut: number; corners: number[] }[];
}

const NEAR = 1e-7;

export const dot3 = (a: Triple, b: Triple) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a: Triple, b: Triple): Triple => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const minus = (a: Triple, b: Triple): Triple => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];

/** Tries every three cuts. That is slow for hundreds of cuts and fine for a dozen. */
export function polyhedron(cuts: Cut[]): Polyhedron {
  const corners: Polyhedron["corners"] = [];
  for (let i = 0; i < cuts.length; i++) {
    for (let j = i + 1; j < cuts.length; j++) {
      for (let k = j + 1; k < cuts.length; k++) {
        const at = meet(cuts[i], cuts[j], cuts[k]);
        if (!at || cuts.some(({ normal, limit }) => dot3(normal, at) > limit + NEAR)) continue;
        if (corners.some((corner) => minus(corner.at, at).every((n) => Math.abs(n) < NEAR))) continue;
        corners.push({ at, tight: cuts.flatMap(({ normal, limit }, n) => (Math.abs(dot3(normal, at) - limit) < NEAR ? [n] : [])) });
      }
    }
  }

  const edges: Polyhedron["edges"] = [];
  corners.forEach((a, i) =>
    corners.slice(i + 1).forEach((b, k) => {
      const shared = a.tight.filter((cut) => b.tight.includes(cut));
      const line = shared.some((p) => shared.some((q) => cross(cuts[p].normal, cuts[q].normal).some((n) => Math.abs(n) > NEAR)));
      if (line) edges.push({ ends: [i, i + 1 + k], cuts: shared });
    })
  );

  const faces = cuts.flatMap(({ normal }, cut) => {
    const on = corners.flatMap(({ tight }, i) => (tight.includes(cut) ? [i] : []));
    return on.length < 3 ? [] : [{ cut, corners: around(on, corners, normal) }];
  });
  return { corners, edges, faces };
}

/** The point where three cuts meet, by Cramer's rule. */
function meet(a: Cut, b: Cut, c: Cut): Triple | null {
  const [bc, ca, ab] = [cross(b.normal, c.normal), cross(c.normal, a.normal), cross(a.normal, b.normal)];
  const determinant = dot3(a.normal, bc);
  if (Math.abs(determinant) < NEAR) return null;
  return [0, 1, 2].map((axis) => (a.limit * bc[axis] + b.limit * ca[axis] + c.limit * ab[axis]) / determinant + 0) as Triple;
}

function around(on: number[], corners: Polyhedron["corners"], normal: Triple): number[] {
  const center = [0, 1, 2].map((axis) => on.reduce((sum, i) => sum + corners[i].at[axis], 0) / on.length) as Triple;
  const right = minus(corners[on[0]].at, center);
  const up = cross(normal, right);
  const angle = (i: number) => {
    const from = minus(corners[i].at, center);
    return Math.atan2(dot3(from, up) / Math.hypot(...up), dot3(from, right) / Math.hypot(...right));
  };
  return [...on].sort((i, j) => angle(i) - angle(j));
}

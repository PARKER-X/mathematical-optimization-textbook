import { Fraction, ONE, ZERO } from "./fraction.ts";
import { type Constraint, type LinearProgram, simplex, type Solution } from "./simplex.ts";

/**
 * Branch and bound for linear programs whose variables must be whole numbers. It keeps every
 * node of the search tree in the order it was handled, with the reason it was closed.
 */
export interface TreeNode {
  id: number;
  parent: number | null;
  depth: number;
  /** The bounds that branching has set on the way here, the tightest of each kind. The last one made this node. */
  bounds: { variable: number; relation: "<=" | ">="; rhs: Fraction }[];
  /** The linear program of this node, or null if it was closed before solving it. */
  relaxation: Solution | null;
  /**
   * "branched": the plan has a fraction, so split on `variable`
   * "whole": the plan is already whole
   * "infeasible": nothing left here
   * "no better": the bound shows that nothing here can beat the best plan so far
   */
  outcome: "branched" | "whole" | "infeasible" | "no better";
  variable: number | null;
  /** After this node: the best plan so far, and what is still possible anywhere in the tree. */
  best: { x: Fraction[]; value: Fraction } | null;
  bound: Fraction | null;
}

export interface TreeSearch {
  /** "unbounded" means that the linear program without whole numbers is. "stopped" means the node limit was reached. */
  status: "optimal" | "infeasible" | "unbounded" | "stopped";
  nodes: TreeNode[];
  x: Fraction[] | null;
  value: Fraction | null;
}

/**
 * `whole` says which variables must be whole numbers. Leave it out for all of them.
 * `next` chooses the open node: the one with the best bound, or the newest one, which goes deep first.
 * `split` chooses the variable: the one closest to a half, or the first with a fraction.
 */
export function branchAndBound(
  problem: LinearProgram,
  { whole = problem.names.map(() => true), nodeLimit = 200, next: order = "bound", split = "half" }: {
    whole?: boolean[]; nodeLimit?: number; next?: "bound" | "deep"; split?: "half" | "first";
  } = {}
): TreeSearch {
  type Open = Pick<TreeNode, "parent" | "depth" | "bounds"> & { bound: Fraction | null };
  const nodes: TreeNode[] = [];
  const open: Open[] = [{ parent: null, depth: 0, bounds: [], bound: null }];
  const better = (a: Fraction, b: Fraction) => a.compare(b) * (problem.goal === "max" ? 1 : -1) > 0;
  let best: TreeNode["best"] = null;

  const finish = (status: TreeSearch["status"]): TreeSearch => ({
    status, nodes, x: best?.x ?? null, value: best?.value ?? null,
  });

  while (open.length > 0) {
    if (nodes.length >= nodeLimit) return finish("stopped");

    // The open node that could still hold the best plan, or the newest one
    const next = order === "deep" ? open[open.length - 1] : open.reduce((a, b) => (a.bound && b.bound && better(b.bound, a.bound) ? b : a));
    open.splice(open.indexOf(next), 1);
    const { parent, depth, bounds } = next;
    const node: TreeNode = {
      id: nodes.length, parent, depth, bounds, relaxation: null, outcome: "no better", variable: null, best, bound: null,
    };
    nodes.push(node);

    if (!best || !next.bound || better(next.bound, best.value)) {
      const relaxation = simplex(withBounds(problem, bounds));
      node.relaxation = relaxation;
      if (relaxation.status === "unbounded") return finish("unbounded");
      if (relaxation.status === "infeasible") {
        node.outcome = "infeasible";
      } else if (!best || better(relaxation.value!, best.value)) {
        const x = relaxation.x!;
        const value = relaxation.value!;
        const variable = split === "half" ? mostFractional(x, whole) : x.findIndex((value, j) => whole[j] && !value.equals(value.floor()));
        if (variable < 0) {
          node.outcome = "whole";
          best = { x, value };
        } else {
          node.outcome = "branched";
          node.variable = variable;
          const down = { variable, relation: "<=" as const, rhs: x[variable].floor() };
          const up = { variable, relation: ">=" as const, rhs: x[variable].ceil() };
          for (const added of [down, up]) {
            const others = bounds.filter((old) => old.variable !== variable || old.relation !== added.relation);
            open.push({ parent: node.id, depth: depth + 1, bounds: [...others, added], bound: value });
          }
        }
      }
    }

    node.best = best;
    node.bound = [...open.map((other) => other.bound!), ...(best ? [best.value] : [])].reduce<Fraction | null>(
      (top, value) => (top && !better(value, top) ? top : value),
      null
    );
  }
  return finish(best ? "optimal" : "infeasible");
}

/** The problem of one node: the original one and the bounds added on the way there. */
export function withBounds(problem: LinearProgram, bounds: TreeNode["bounds"]): LinearProgram {
  const added = bounds.map(({ variable, relation, rhs }): Constraint => ({
    coefficients: problem.names.map((_, j) => (j === variable ? ONE : ZERO)),
    relation,
    rhs,
  }));
  return { ...problem, constraints: [...problem.constraints, ...added] };
}

/** The variable whose fraction is closest to one half, or -1 if all that must be whole are. */
function mostFractional(x: Fraction[], whole: boolean[]) {
  const half = new Fraction(1n, 2n);
  let chosen = -1;
  let closest = half;
  x.forEach((value, j) => {
    const distance = value.minus(value.floor()).minus(half).abs();
    if (whole[j] && distance.compare(closest) < 0) [chosen, closest] = [j, distance];
  });
  return chosen;
}

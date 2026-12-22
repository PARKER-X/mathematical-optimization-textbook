/** An arc carries any amount from 0 to its capacity. Without a capacity there is no limit. */
export interface Arc {
  from: string;
  to: string;
  cost: number;
  capacity?: number;
}

export interface Flow {
  /** The amount on each arc, in the order given. */
  flow: number[];
  cost: number;
  /** Supply that cannot reach any demand. */
  unsent: number;
}

/**
 * Sends as much as possible from the nodes with a positive supply to those with a negative one,
 * at the lowest total cost: again and again along the cheapest path that still has room, where
 * a path may also take back flow that was sent before. Costs must not be negative. With whole
 * supplies and capacities, every flow is whole.
 */
export function minCostFlow(arcs: Arc[], supplies: Record<string, number>): Flow {
  if (arcs.some((arc) => arc.cost < 0)) throw new RangeError("Costs must not be negative");
  const flow = arcs.map(() => 0);
  const left = { ...supplies };
  const nodes = [...new Set([...Object.keys(supplies), ...arcs.flatMap((arc) => [arc.from, arc.to])])];

  for (;;) {
    // The cheapest way to every node from any node that still has supply (Bellman–Ford)
    const distance = new Map(nodes.map((node) => [node, (left[node] ?? 0) > 0 ? 0 : Infinity]));
    const arrival = new Map<string, { arc: number; back: boolean }>();
    const improve = (from: string, to: string, cost: number, arc: number, back: boolean) => {
      if (distance.get(from)! + cost >= distance.get(to)! - 1e-9) return false;
      distance.set(to, distance.get(from)! + cost);
      arrival.set(to, { arc, back });
      return true;
    };
    for (let changed = true; changed; ) {
      changed = false;
      arcs.forEach(({ from, to, cost, capacity = Infinity }, i) => {
        if (flow[i] < capacity && improve(from, to, cost, i, false)) changed = true;
        if (flow[i] > 0 && improve(to, from, -cost, i, true)) changed = true;
      });
    }

    const target = nodes
      .filter((node) => (left[node] ?? 0) < 0 && distance.get(node)! < Infinity)
      .reduce<string | null>((a, b) => (a !== null && distance.get(a)! <= distance.get(b)! ? a : b), null);
    if (target === null) break;

    const path: { arc: number; back: boolean }[] = [];
    let node = target;
    for (let step = arrival.get(node); step; step = arrival.get(node)) {
      path.push(step);
      node = step.back ? arcs[step.arc].to : arcs[step.arc].from;
    }
    const room = path.map(({ arc, back }) => (back ? flow[arc] : (arcs[arc].capacity ?? Infinity) - flow[arc]));
    const amount = Math.min(left[node], -left[target], ...room);
    for (const { arc, back } of path) flow[arc] += back ? -amount : amount;
    left[node] -= amount;
    left[target] += amount;
  }

  return {
    flow,
    cost: arcs.reduce((total, arc, i) => total + arc.cost * flow[i], 0),
    unsent: Object.values(left).reduce((total, amount) => total + Math.max(0, amount), 0),
  };
}

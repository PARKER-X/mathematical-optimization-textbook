/** Pushing flow through a small network by hand: what is left, which routes are open, and the cut that ends it. */

export interface Pipe {
  from: string;
  to: string;
  capacity: number;
}

/** One step of a route: along a pipe, or against it, which takes earlier flow back */
export interface Hop {
  pipe: number;
  back: boolean;
}

export interface Route {
  nodes: string[];
  hops: Hop[];
  /** How much fits through */
  room: number;
}

function exits(pipes: Pipe[], flow: number[], node: string, undo: boolean): (Hop & { to: string; room: number })[] {
  return pipes.flatMap(({ from, to, capacity }, pipe) => [
    ...(from === node && flow[pipe] < capacity ? [{ pipe, back: false, to, room: capacity - flow[pipe] }] : []),
    ...(undo && to === node && flow[pipe] > 0 ? [{ pipe, back: true, to: from, room: flow[pipe] }] : []),
  ]);
}

/** Every open route that visits no place twice, short ones first */
export function openRoutes(pipes: Pipe[], flow: number[], start: string, end: string, undo = true): Route[] {
  const found: Route[] = [];
  const walk = (route: Route) => {
    const node = route.nodes.at(-1)!;
    if (node === end) {
      found.push(route);
      return;
    }
    for (const { pipe, back, to, room } of exits(pipes, flow, node, undo)) {
      if (!route.nodes.includes(to)) walk({ nodes: [...route.nodes, to], hops: [...route.hops, { pipe, back }], room: Math.min(route.room, room) });
    }
  };
  walk({ nodes: [start], hops: [], room: Infinity });
  return found.sort((a, b) => a.nodes.length - b.nodes.length || b.room - a.room);
}

export function push(flow: number[], { hops, room }: Route): number[] {
  const next = [...flow];
  for (const { pipe, back } of hops) next[pipe] += back ? -room : room;
  return next;
}

/** The places that one more unit could still reach */
export function reachable(pipes: Pipe[], flow: number[], start: string, undo = true): Set<string> {
  const seen = new Set([start]);
  for (const node of seen) for (const { to } of exits(pipes, flow, node, undo)) seen.add(to);
  return seen;
}

/** The pipes that lead out of a set of places, and what they can carry together */
export function cutOf(pipes: Pipe[], side: Set<string>) {
  const across = pipes.map((_, i) => i).filter((i) => side.has(pipes[i].from) && !side.has(pipes[i].to));
  return { across, capacity: across.reduce((sum, i) => sum + pipes[i].capacity, 0) };
}

export function arriving(pipes: Pipe[], flow: number[], end: string) {
  return pipes.reduce((sum, { from, to }, i) => sum + (to === end ? flow[i] : 0) - (from === end ? flow[i] : 0), 0);
}

import type { Cut, Job, Plan } from "../../../code/four-shippable-or-micro-saas-blueprints/cutopt/frontend/src/api.ts";
import type { Model, Row, Solution } from "../solver/model.ts";

/**
 * CutOpt's optimizer for the copy of its screen that runs inside the chapter. It lists every way to cut a bar and
 * lets HiGHS choose, so it is exact, and only for small orders. The real one is code/…/cutopt/optimization.
 */
export const TOO_MANY = "This page plans small orders only. Take fewer kinds of pieces, or longer ones.";
const LIMIT = 60_000;

const roomOf = (job: Job, bar: number) => job.bars[bar].length + job.blade;
const takes = (job: Job, piece: number) => job.pieces[piece].length + job.blade;

/** Every way to cut one bar that leaves no room for another piece, or null if there are too many to list. */
export function fullCuts(job: Job, limit = LIMIT): Omit<Cut, "times">[] | null {
  const found: Omit<Cut, "times">[] = [];
  let steps = 0;
  for (let bar = 0; bar < job.bars.length; bar++) {
    const started: { counts: number[]; room: number }[] = [{ counts: [], room: roomOf(job, bar) }];
    for (let next = started.pop(); next; next = started.pop()) {
      if (++steps > limit) return null;
      const { counts, room } = next;
      if (counts.length === job.pieces.length) {
        if (job.pieces.every((piece, i) => room < takes(job, i) || counts[i] === piece.quantity)) found.push({ bar, counts });
        continue;
      }
      const most = Math.min(job.pieces[counts.length].quantity, Math.floor(room / takes(job, counts.length)));
      for (let n = 0; n <= most; n++) started.push({ counts: [...counts, n], room: room - n * takes(job, counts.length) });
    }
  }
  return found;
}

/** More than the dearest bar, so a piece that can have a bar gets one */
const fine = (job: Job) => Math.max(...job.bars.map(({ price }) => price)) + 100;

export function modelOf(job: Job, cuts: Omit<Cut, "times">[]): Model {
  const uncut = cuts.length;
  return {
    goal: "min",
    variables: [
      ...cuts.map(({ bar }, k) => ({ name: `x${k}`, cost: job.bars[bar].price, lower: 0, upper: Infinity, whole: true })),
      ...job.pieces.map(({ quantity }, i) => ({ name: `u${i}`, cost: fine(job), lower: 0, upper: quantity, whole: true })),
    ],
    constraints: [
      ...job.pieces.map(({ quantity }, i) => ({
        name: `piece ${i}`,
        terms: [...cuts.flatMap(({ counts }, k): Row["terms"] => (counts[i] ? [[k, counts[i]]] : [])), [uncut + i, 1] as [number, number]],
        lower: quantity,
        upper: Infinity,
      })),
      ...job.bars.flatMap(({ available }, bar) =>
        available === null ? [] : [{ name: `bar ${bar}`, terms: cuts.flatMap((cut, k): Row["terms"] => (cut.bar === bar ? [[k, 1]] : [])), lower: -Infinity, upper: available }],
      ),
    ],
  };
}

/** The plan with every piece that is too many taken out again, as in by_hand.py */
function tidy(cuts: Cut[], job: Job): Omit<Plan, "lowest" | "best" | "by_hand"> {
  const extra = job.pieces.map(({ quantity }, i) => cuts.reduce((sum, { counts, times }) => sum + counts[i] * times, 0) - quantity);
  const tidied = new Map<string, Cut>();
  for (const { bar, counts, times } of cuts) {
    for (let k = 0; k < times; k++) {
      const kept = counts.map((count, i) => {
        const out = Math.max(0, Math.min(count, extra[i]));
        extra[i] -= out;
        return count - out;
      });
      if (!kept.some(Boolean)) continue;
      const key = `${bar} ${kept}`;
      tidied.set(key, { bar, counts: kept, times: (tidied.get(key)?.times ?? 0) + 1 });
    }
  }
  const order = (a: Cut, b: Cut) => {
    const i = a.counts.findIndex((count, i) => count !== b.counts[i]);
    return a.bar - b.bar || b.counts[i] - a.counts[i];
  };
  const all = [...tidied.values()].sort(order);
  return { cuts: all, missing: extra.map((more) => Math.max(0, -more)), cost: all.reduce((sum, { bar, times }) => sum + job.bars[bar].price * times, 0) };
}

/** Longest pieces first, each into the first bar that still has room */
export function byHand(job: Job) {
  const left = job.bars.map(({ available }) => available ?? Infinity);
  const each = ({ price, length }: Job["bars"][number]) => price / length;
  const order = job.bars.map((_, b) => b).sort((a, b) => each(job.bars[a]) - each(job.bars[b]) || job.bars[a].length - job.bars[b].length);
  const started: { bar: number; room: number; counts: number[] }[] = [];
  for (const i of job.pieces.map((_, i) => i).sort((a, b) => job.pieces[b].length - job.pieces[a].length)) {
    for (let k = 0; k < job.pieces[i].quantity; k++) {
      let place = started.find(({ room }) => takes(job, i) <= room);
      if (!place) {
        const bar = order.find((b) => left[b] > 0 && takes(job, i) <= roomOf(job, b));
        if (bar === undefined) break;
        left[bar]--;
        place = { bar, room: roomOf(job, bar), counts: job.pieces.map(() => 0) };
        started.push(place);
      }
      place.counts[i]++;
      place.room -= takes(job, i);
    }
  }
  return tidy(started.map(({ bar, counts }) => ({ bar, counts, times: 1 })), job);
}

export function planFrom(job: Job, cuts: Omit<Cut, "times">[], { status, x }: Pick<Solution, "status" | "x">): Plan {
  const hand = byHand(job);
  const plan = x ? tidy(cuts.map((cut, k) => ({ ...cut, times: Math.round(x[k]) })).filter(({ times }) => times > 0), job) : hand;
  const best = status === "optimal" && !plan.missing.some(Boolean);
  return { ...plan, lowest: best ? plan.cost : null, best, by_hand: hand.missing.some(Boolean) ? null : hand.cost };
}

/** The lowest point of a wavy curve of one variable, with proof: bowls below the curve, box by box. */

export interface Wave {
  f: (x: number) => number;
  slope: (x: number) => number;
  /** The curve never bends down more than this: f'' >= -most */
  most: number;
  from: number;
  to: number;
}

export interface Box {
  low: number;
  high: number;
  /** Nothing in the box is below this */
  floor: number;
  /** Where the bowl is lowest */
  at: number;
}

export interface SearchStep {
  /** Boxes that may still hold something better, the lowest floor first */
  open: Box[];
  /** Boxes that cannot */
  closed: Box[];
  best: { x: number; value: number };
  /** The lowest floor of all: nothing on the whole range is below it */
  floor: number;
}

/** A bowl that touches the curve at both ends of the box and never lies above it. */
export function bowl({ f, most }: Wave, low: number, high: number) {
  return (x: number) => f(x) + (most / 2) * (x - low) * (x - high);
}

function boxOf(wave: Wave, low: number, high: number): Box {
  let [a, b] = [low, high];
  for (let k = 0; k < 60; k++) {
    const middle = (a + b) / 2;
    // The slope of a bowl only rises, so halving finds its zero, or an end
    if (wave.slope(middle) + (wave.most / 2) * (2 * middle - low - high) < 0) a = middle;
    else b = middle;
  }
  const at = (a + b) / 2;
  return { low, high, at, floor: bowl(wave, low, high)(at) };
}

/** Every step of the search: each one splits the open box with the lowest floor where its bowl is lowest. */
export function searchValleys(wave: Wave, gap = 1e-3, most = 200): SearchStep[] {
  const first = boxOf(wave, wave.from, wave.to);
  const start = [wave.from, wave.to, first.at].reduce((a, b) => (wave.f(b) < wave.f(a) ? b : a));
  let state: SearchStep = { open: [first], closed: [], best: { x: start, value: wave.f(start) }, floor: first.floor };
  const steps = [state];
  while (state.open.length > 0 && steps.length < most) {
    const [box, ...rest] = state.open;
    const halves = [boxOf(wave, box.low, box.at), boxOf(wave, box.at, box.high)];
    let { best } = state;
    for (const { at } of [box, ...halves]) if (wave.f(at) < best.value) best = { x: at, value: wave.f(at) };
    const all = [...rest, ...halves];
    const hopeless = (one: Box) => one.floor >= best.value - gap;
    const open = all.filter((one) => !hopeless(one)).sort((a, b) => a.floor - b.floor);
    const closed = [...state.closed, ...all.filter(hopeless)];
    state = { open, closed, best, floor: Math.min(best.value, ...[...open, ...closed].map((one) => one.floor)) };
    steps.push(state);
  }
  return steps;
}

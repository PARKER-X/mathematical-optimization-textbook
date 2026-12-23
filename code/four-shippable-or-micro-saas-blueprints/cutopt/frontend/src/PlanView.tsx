import type { Cut, Job, Plan } from "./api.ts";
import { writeLength, writePrice } from "./lengths.ts";

/** The plan as the person at the saw needs it: one drawing for each way to cut, and how often to cut that way. */
export function PlanView({ job, plan }: { job: Job; plan: Plan }) {
  const { pieces, bars, unit } = job;
  const missing = plan.missing.flatMap((count, i) => (count ? [`${count} × ${pieces[i].name}`] : []));
  const saved = plan.by_hand === null || missing.length ? 0 : plan.by_hand - plan.cost;

  return (
    <section className="plan" aria-label="Cutting plan">
      <h2>{writePrice(plan.cost)} USD of new material</h2>
      {missing.length > 0 && (
        <p className="problem">There are not enough bars. Missing: {missing.join(", ")}. Add bars, or a kind that you can buy.</p>
      )}
      <p>{verdict(plan, missing.length > 0)}</p>
      {saved > 0 && <p>Cutting the longest pieces first would cost {writePrice(plan.by_hand!)} USD, which is {writePrice(saved)} USD more.</p>}
      <ol>
        {plan.cuts.map((cut, at) => {
          const bar = bars[cut.bar];
          const list = cut.counts.flatMap((count, i) => (count ? [`${count} × ${pieces[i].name} ${writeLength(pieces[i].length, unit)}`] : []));
          const over = leftOver(cut, job);
          return (
            <li key={at}>
              <h3>{cut.times} × {bar.name}, {writeLength(bar.length, unit)} {unit}</h3>
              <Drawing cut={cut} job={job} />
              <p>{list.join(", ")}. Left over: {over ? `${writeLength(over, unit)} ${unit}` : "nothing"}.</p>
            </li>
          );
        })}
      </ol>
    </section>
  );
}

function verdict({ best, cost, lowest }: Plan, missing: boolean): string {
  if (missing) return "This plan cuts as many of the pieces as we could fit.";
  if (best) return "No plan can be cheaper. This is proven.";
  if (lowest === null) return "This is the best plan we found in the time we had.";
  return `This is the best plan we found. A cheaper one could save at most ${writePrice(cost - lowest)} USD.`;
}

function leftOver({ bar, counts }: Cut, { pieces, bars, blade }: Job): number {
  const number = counts.reduce((sum, count) => sum + count, 0);
  const cut = counts.reduce((sum, count, i) => sum + count * pieces[i].length, 0);
  return Math.max(0, bars[bar].length - cut - number * blade); // the piece that is left over is cut off too
}

function Drawing({ cut, job }: { cut: Cut; job: Job }) {
  const { pieces, bars, unit } = job;
  const longest = Math.max(...bars.map(({ length }) => length));
  const share = (steps: number) => `${(100 * steps) / bars[cut.bar].length}%`;
  return (
    <div className="bar" aria-hidden style={{ width: `${(100 * bars[cut.bar].length) / longest}%` }}>
      {cut.counts.flatMap((count, i) =>
        Array.from({ length: count }, (_, k) => (
          <span key={`${i} ${k}`} className="piece" title={pieces[i].name} style={{ width: share(pieces[i].length) }}>
            {pieces[i].length > longest / 10 && ( // the text would not fit into less
              <>
                <b>{pieces[i].name}</b>
                {writeLength(pieces[i].length, unit)}
              </>
            )}
          </span>
        )),
      )}
    </div>
  );
}

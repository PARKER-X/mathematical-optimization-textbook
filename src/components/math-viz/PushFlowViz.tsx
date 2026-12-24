"use client";

import React, { useState } from "react";
import clsx from "clsx";
import { button, Checkbox, Choice } from "@/components/kit/Controls";
import { BLUE, BLUE_AREA, HALO, ORANGE, ORANGE_FILL } from "@/components/kit/Plot";
import { Columns, Facts, Remark, Widget } from "@/components/kit/Widget";
import { arriving, cutOf, openRoutes, type Pipe, push, reachable, type Route } from "@/lib/or/push-flow";

const PLACE: Record<string, [number, number]> = { S: [40, 110], A: [190, 40], B: [190, 180], T: [340, 110] };
const pipes = (list: [string, string, number][]): Pipe[] => list.map(([from, to, capacity]) => ({ from, to, capacity }));
const NETWORKS = {
  trap: { name: "Water for the town", pipes: pipes([["S", "A", 6], ["S", "B", 8], ["A", "B", 6], ["A", "T", 6], ["B", "T", 8]]) },
  other: { name: "Other pipes", pipes: pipes([["S", "A", 10], ["S", "B", 8], ["A", "B", 4], ["A", "T", 6], ["B", "T", 9]]) },
};
const EMPTY = [0, 0, 0, 0, 0];
const START = { network: "trap" as keyof typeof NETWORKS, history: [EMPTY], undo: false };

export function PushFlowViz() {
  const [{ network, history, undo }, set] = useState(START);
  const [hover, setHover] = useState<Route | null>(null);
  const list = NETWORKS[network].pipes;
  const flow = history.at(-1)!;
  const routes = openRoutes(list, flow, "S", "T", undo);
  const total = arriving(list, flow, "T");
  const side = reachable(list, flow, "S", undo);
  const stuck = routes.length === 0;
  const { across, capacity } = cutOf(list, side);
  const proved = stuck && capacity === total;

  return (
    <Widget
      title="Push until nothing goes through"
      about="Send as much water as possible from S to T. Pick an open route, and as much as fits goes through it."
      result={`${total} arrive`}
      onReset={() => { set(START); setHover(null); }}
      tries={[
        "Push the route S → A → B → T first, and then go on until you are stuck. How much arrives?",
        "Now allow taking flow back. A new route appears that runs against a pipe. It does not pump water backward. It sends less through it.",
        "When nothing is open anymore, look at the marked pipes. Everything has to pass through them, and they are full. That is the proof.",
      ]}
    >
      <Columns>
        <svg viewBox="0 0 380 222" role="img" aria-label={`Water in the pipes: ${list.map(({ from, to, capacity: most }, i) => `${flow[i]} of ${most} from ${from} to ${to}`).join(", ")}.`} className="mx-auto w-full max-w-[460px] select-none">
          {list.map(({ from, to, capacity: most }, i) => {
            const [[x1, y1], [x2, y2]] = [PLACE[from], PLACE[to]];
            const length = Math.hypot(x2 - x1, y2 - y1);
            const [dx, dy] = [(x2 - x1) / length, (y2 - y1) / length];
            const [endX, endY] = [x2 - 21 * dx, y2 - 21 * dy];
            const hop = hover?.hops.find(({ pipe }) => pipe === i);
            const cut = stuck && across.includes(i);
            const upright = from === "A" && to === "B";
            return (
              <g key={i}>
                <line x1={x1 + 21 * dx} y1={y1 + 21 * dy} x2={endX - 8 * dx} y2={endY - 8 * dy} strokeWidth={2 + most} strokeLinecap="butt" className={clsx("opacity-25", hop ? ORANGE : BLUE)} />
                {flow[i] > 0 && <line x1={x1 + 21 * dx} y1={y1 + 21 * dy} x2={endX - 8 * dx} y2={endY - 8 * dy} strokeWidth={flow[i]} className={hop?.back ? ORANGE : BLUE} />}
                <polygon points={[[endX, endY], [endX - 11 * dx - 6 * dy, endY - 11 * dy + 6 * dx], [endX - 11 * dx + 6 * dy, endY - 11 * dy - 6 * dx]].join(" ")} className={hop ? ORANGE_FILL : "fill-ink"} />
                <text x={(x1 + x2) / 2 + (upright ? 13 : 0)} y={(y1 + y2) / 2 + (upright ? 4 : y1 + y2 < 220 ? -17 : 28)} textAnchor={upright ? "start" : "middle"} className={clsx("fill-ink font-mono text-[11px] font-semibold", HALO)}>
                  {flow[i]} of {most}{cut ? " ✂" : ""}
                </text>
              </g>
            );
          })}
          {Object.entries(PLACE).map(([node, [x, y]]) => (
            <g key={node}>
              <circle cx={x} cy={y} r={17} strokeWidth={1.75} className="fill-surface stroke-ink" />
              {side.has(node) && <circle cx={x} cy={y} r={17} className={BLUE_AREA} />}
              <text x={x} y={y + 4} textAnchor="middle" className="fill-ink font-mono text-[12px] font-bold">{node}</text>
            </g>
          ))}
        </svg>
        <div className="space-y-3">
          <Choice label="Network" value={network} options={{ trap: NETWORKS.trap.name, other: NETWORKS.other.name }} onChange={(value) => set({ network: value, history: [EMPTY], undo })} />
          <Checkbox checked={undo} onChange={(value) => set({ network, history, undo: value })}>Routes may take flow back</Checkbox>
          <div>
            <p className="mb-1 text-xs text-ink">{stuck ? "No route is open" : "Open routes"}</p>
            <div className="flex flex-wrap gap-1.5">
              {routes.map((route) => (
                <button key={route.nodes.join()} type="button" className={button} onMouseEnter={() => setHover(route)} onMouseLeave={() => setHover(null)} onFocus={() => setHover(route)} onBlur={() => setHover(null)}
                  onClick={() => { set({ network, history: [...history, push(flow, route)], undo }); setHover(null); }}>
                  {route.nodes.join(" → ")}: {route.room}{route.hops.some(({ back }) => back) ? " (takes back)" : ""}
                </button>
              ))}
              {history.length > 1 && <button type="button" className={button} onClick={() => set({ network, history: history.slice(0, -1), undo })}>Undo last push</button>}
            </div>
          </div>
          <Facts items={[
            { label: "Arrives at T", value: String(total) },
            { label: "S can still reach", value: [...side].join(", ") },
          ]} />
        </div>
      </Columns>
      <Remark>
        {proved
          ? `The marked pipes can carry ${capacity} together, and every drop has to cross them. ${total} arrive. So more is impossible.`
          : stuck
            ? `Stuck at ${total}. But the marked pipes could carry ${capacity} together. So this is no proof. Allow routes that take flow back.`
            : "The pale width of a pipe is what it can carry, the strong width is what flows."}
      </Remark>
    </Widget>
  );
}

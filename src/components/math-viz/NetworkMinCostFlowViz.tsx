"use client";

import React, { useState } from "react";
import clsx from "clsx";
import { Slider } from "@/components/kit/Controls";
import { BLUE, BLUE_FILL, HALO, ORANGE, ORANGE_FILL } from "@/components/kit/Plot";
import { Columns, Facts, Remark, Widget } from "@/components/kit/Widget";
import { minCostFlow } from "@/lib/or/min-cost-flow";

const PLACE = { S: [44, 96], A: [190, 40], B: [190, 152], T: [336, 96] } as const;
type Node = keyof typeof PLACE;
interface Arc {
  from: Node;
  to: Node;
  cost: number;
  capacity?: number;
}

const START = { supply: 8, capacity: 5 };

export function NetworkMinCostFlowViz() {
  const [{ supply, capacity }, set] = useState(START);
  const arcs: Arc[] = [
    { from: "S", to: "A", cost: 2, capacity },
    { from: "A", to: "T", cost: 3 },
    { from: "S", to: "B", cost: 4 },
    { from: "B", to: "T", cost: 3 },
  ];
  const { flow, cost } = minCostFlow(arcs, { S: supply, T: -supply });
  const [upper, , lower] = flow;
  const [cheap, dear] = [arcs[0].cost + arcs[1].cost, arcs[2].cost + arcs[3].cost];

  return (
    <Widget
      title="The cheapest way through a network"
      about={`Send goods from S to T. The upper route costs ${cheap} USD per unit, but its first arc has a capacity. The lower route costs ${dear} USD.`}
      result={`Cost ${cost} USD`}
      onReset={() => set(START)}
      tries={[
        "Raise the supply above the capacity. Each extra unit has to take the lower route.",
        "Set the capacity to 0. Everything goes the dearer way.",
        "Look for a setting with a fractional flow. There is none: with whole supplies and capacities, some cheapest flow is always whole, and this method finds it.",
      ]}
    >
      <Columns>
        <Network arcs={arcs} flow={flow} supply={supply} />
        <div className="space-y-3">
          <Slider label="Supply at S" value={supply} shown={`${supply} units`} min={1} max={12} onChange={(value) => set({ supply: value, capacity })} />
          <Slider label="Capacity from S to A" value={capacity} shown={`${capacity} units`} min={0} max={12} onChange={(value) => set({ supply, capacity: value })} />
          <Facts
            items={[
              { label: "Upper route", value: `${upper} units`, note: `${upper} × ${cheap} = ${upper * cheap} USD` },
              { label: "Lower route", value: `${lower} units`, note: `${lower} × ${dear} = ${lower * dear} USD` },
            ]}
          />
        </div>
      </Columns>
      <Remark>
        {upper < capacity
          ? `The upper route has room for ${capacity - upper} more, so one more unit would cost ${cheap} USD.`
          : `The upper route has no room left. One more unit would cost ${dear} USD. One more unit of capacity ${lower > 0 ? `would save ${dear - cheap} USD` : "would save nothing yet, because nothing uses the lower route"}.`}
      </Remark>
    </Widget>
  );
}

function Network({ arcs, flow, supply }: { arcs: Arc[]; flow: number[]; supply: number }) {
  const label = arcs.map(({ from, to }, i) => `${flow[i]} from ${from} to ${to}`).join(", ");
  return (
    <svg viewBox="0 0 380 192" role="img" aria-label={`Flow in units: ${label}.`} className="mx-auto w-full max-w-[440px] select-none">
      {arcs.map(({ from, to, cost, capacity }, i) => {
        const [[x1, y1], [x2, y2]] = [PLACE[from], PLACE[to]];
        const length = Math.hypot(x2 - x1, y2 - y1);
        const [dx, dy] = [(x2 - x1) / length, (y2 - y1) / length];
        // Where the arrow ends, just outside the circle
        const [endX, endY] = [x2 - 22 * dx, y2 - 22 * dy];
        const upper = i < 2;
        return (
          <g key={i}>
            <line
              x1={x1 + 24 * dx} y1={y1 + 24 * dy} x2={endX - 9 * dx} y2={endY - 9 * dy}
              strokeWidth={flow[i] > 0 ? 1.5 + flow[i] * 0.35 : 1.25}
              strokeDasharray={flow[i] > 0 ? undefined : "4 4"}
              className={upper ? BLUE : ORANGE}
            />
            <polygon
              points={[[endX, endY], [endX - 11 * dx - 5 * dy, endY - 11 * dy + 5 * dx], [endX - 11 * dx + 5 * dy, endY - 11 * dy - 5 * dx]].join(" ")}
              className={upper ? BLUE_FILL : ORANGE_FILL}
            />
            <text x={(x1 + x2) / 2 + (i % 2 === 0 ? -12 : 12)} y={(y1 + y2) / 2 + (upper ? -14 : 24)} textAnchor={i % 2 === 0 ? "end" : "start"} className={clsx("fill-ink font-mono text-[10px] font-semibold", HALO)}>
              {flow[i]}{capacity === undefined ? "" : ` of ${capacity}`} · {cost} USD
            </text>
          </g>
        );
      })}
      {(Object.keys(PLACE) as Node[]).map((node) => (
        <g key={node}>
          <circle cx={PLACE[node][0]} cy={PLACE[node][1]} r={19} strokeWidth={1.75} className="fill-surface stroke-ink" />
          <text x={PLACE[node][0]} y={PLACE[node][1] + (node === "S" || node === "T" ? -1 : 4)} textAnchor="middle" className="fill-ink font-mono text-[11px] font-bold">{node}</text>
          {(node === "S" || node === "T") && (
            <text x={PLACE[node][0]} y={PLACE[node][1] + 11} textAnchor="middle" className="fill-ink font-mono text-[10px]">{node === "S" ? "+" : "−"}{supply}</text>
          )}
        </g>
      ))}
    </svg>
  );
}

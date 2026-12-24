"use client";

import React, { useState } from "react";
import clsx from "clsx";
import { Checkbox, Presets, Slider } from "@/components/kit/Controls";
import { BLUE, BLUE_AREA, HALO, ORANGE_FILL } from "@/components/kit/Plot";
import { Columns, Facts, Remark, Widget } from "@/components/kit/Widget";
import { type Cut, dot3, polyhedron, type Triple } from "@/lib/or/polyhedron";

type NamedCut = Cut & { name: string };

const NAMES = ["x₁", "x₂", "x₃"];
const POSITIVE: NamedCut[] = NAMES.map((name, i) => ({ name: `${name} ≥ 0`, normal: [0, 1, 2].map((k) => (k === i ? -1 : 0)) as Triple, limit: 0 }));
const upTo = (axis: number, limit: number): NamedCut => ({ name: `${NAMES[axis]} ≤ ${limit}`, normal: [0, 1, 2].map((k) => (k === axis ? 1 : 0)) as Triple, limit });
/** Where the picture ends if a region goes on for ever */
const EDGE = 6;
const VIEW = [0, 1, 2].map((axis) => upTo(axis, EDGE));

const PRESETS: { label: string; cuts: NamedCut[] }[] = [
  { label: "A block with a cut", cuts: [upTo(0, 4), upTo(1, 4), upTo(2, 4), { name: "x₁ + x₂ + x₃ ≤ 9", normal: [1, 1, 1], limit: 9 }] },
  {
    label: "A pyramid",
    cuts: [
      { name: "x₃ ≤ 2x₁", normal: [-2, 0, 1], limit: 0 }, { name: "x₃ ≤ 8 − 2x₁", normal: [2, 0, 1], limit: 8 },
      { name: "x₃ ≤ 2x₂", normal: [0, -2, 1], limit: 0 }, { name: "x₃ ≤ 8 − 2x₂", normal: [0, 2, 1], limit: 8 },
    ],
  },
  { label: "Open to one side", cuts: [upTo(1, 4), upTo(2, 3), { name: "x₁ + x₂ ≥ 2", normal: [-1, -1, 0], limit: -2 }] },
];
const START = { profit: [3, 2, 1] as Triple, turn: 205, tilt: 25 };

/** A region in space that the reader can turn. The best corner is marked, with the limits that it lies on. */
export function PolyhedronViz() {
  const [cuts, setCuts] = useState(PRESETS[0].cuts);
  const [used, setUsed] = useState(PRESETS[0].cuts.map(() => true));
  const [{ profit, turn, tilt }, set] = useState(START);
  const pick = (cuts: NamedCut[]) => { setCuts(cuts); setUsed(cuts.map(() => true)); };
  const change = (part: Partial<typeof START>) => set((old) => ({ ...old, ...part }));

  const limits = [...POSITIVE, ...cuts.filter((_, i) => used[i])];
  const all = [...limits, ...VIEW];
  const isEnd = (cut: number) => cut >= limits.length;
  const { corners, edges, faces } = polyhedron(all);

  // Seen from the front, slightly from above
  const [c, s] = [Math.cos((turn * Math.PI) / 180), Math.sin((turn * Math.PI) / 180)];
  const [ct, st] = [Math.cos((tilt * Math.PI) / 180), Math.sin((tilt * Math.PI) / 180)];
  const place = ([x, y, z]: Triple) => {
    const [across, deep] = [(x - 2.4) * c - (y - 2.4) * s, (x - 2.4) * s + (y - 2.4) * c];
    return [200 + across * 38, 180 - ((z - 1.9) * ct + deep * st) * 38];
  };
  const toEye: Triple = [-s * ct, -c * ct, st];
  const path = (points: Triple[]) => points.map((point) => place(point).map((n) => n.toFixed(1)).join(",")).join(" ");
  const inFront = (cut: number) => dot3(all[cut].normal, toEye) > 1e-9;

  const real = corners.filter(({ tight }) => !tight.some(isEnd));
  const value = Math.max(...corners.map(({ at }) => dot3(profit, at)));
  const best = corners.filter(({ at }) => dot3(profit, at) > value - 1e-7);
  const bestReal = best.filter(({ tight }) => !tight.some(isEnd));
  const endless = best.length > 0 && bestReal.length === 0;
  const shownEdges = edges.filter(({ cuts }) => !cuts.some(isEnd));
  const rays = shownEdges.filter(({ ends }) => ends.some((i) => corners[i].tight.some(isEnd))).length;
  const name = ({ at }: { at: Triple }) => `(${at.map((n) => Number(n.toFixed(2))).join(", ")})`;

  return (
    <Widget
      title="A region with three products"
      about="Turn it, switch limits on and off, and change the profits. The best corner is orange."
      result={endless ? "no best plan" : `best: ${bestReal.map(name).slice(0, 2).join(" and ")}${bestReal.length > 2 ? " …" : ""}`}
      onReset={() => { pick(PRESETS[0].cuts); set(START); }}
      tries={[
        "Change the profits slowly. The best corner stays for a while and then jumps to a neighbor.",
        "Set all three profits to the same value. Now a whole face of the cut block is best, and its corners all light up.",
        "In the pyramid, the tip lies on four limits, one more than necessary.",
        "In the open region, set the profit of x₁ to 0 and then to 1. In the direction of x₁ nothing stops you.",
      ]}
    >
      <Presets items={PRESETS} onPick={({ cuts }) => pick(cuts)} />
      <Columns>
        <svg viewBox="0 0 400 325" role="img" aria-label={`A region with ${real.length} corners. The best is ${endless ? "nowhere" : bestReal.map(name).join(" and ")}.`} className="mx-auto w-full max-w-[440px] select-none">
          {NAMES.map((axis, i) => {
            const [x1, y1] = place([0, 0, 0]);
            const [x2, y2] = place([0, 1, 2].map((k) => (k === i ? 5.2 : 0)) as Triple);
            return (
              <g key={axis}>
                <line x1={x1} y1={y1} x2={x2} y2={y2} className="stroke-muted" />
                <text x={x2 + (x2 - x1) * 0.05} y={y2 + (y2 - y1) * 0.05 + 4} textAnchor="middle" className="fill-ink text-[12px] font-semibold">{axis}</text>
              </g>
            );
          })}
          {faces.filter(({ cut }) => !isEnd(cut) && inFront(cut)).map(({ cut, corners: ring }) => (
            <polygon key={cut} points={path(ring.map((i) => corners[i].at))} className={BLUE_AREA} />
          ))}
          {shownEdges.map(({ ends, cuts }) => (
            <polyline
              key={ends.join()}
              points={path(ends.map((i) => corners[i].at))}
              strokeWidth={cuts.some(inFront) ? 2 : 1}
              strokeDasharray={cuts.some(inFront) ? undefined : "3 4"}
              className={clsx("fill-none", BLUE)}
            />
          ))}
          {real.map((corner, i) => {
            const [x, y] = place(corner.at);
            const isBest = bestReal.includes(corner);
            return (
              <g key={i}>
                <circle cx={x} cy={y} r={isBest ? 6.5 : 3.5} strokeWidth={1.5} className={isBest ? clsx(ORANGE_FILL, "stroke-surface") : "fill-surface stroke-ink"} />
                {isBest && <text x={x + 9} y={y - 8} className={clsx("fill-ink font-mono text-[11px] font-semibold", HALO)}>{name(corner)}</text>}
              </g>
            );
          })}
        </svg>
        <div className="space-y-2">
          <Slider label="Turn" value={turn} shown={`${turn}°`} min={0} max={360} onChange={(turn) => change({ turn })} />
          <Slider label="Tilt" value={tilt} shown={`${tilt}°`} min={0} max={80} onChange={(tilt) => change({ tilt })} />
          {NAMES.map((name, i) => (
            <Slider key={name} label={`Profit of ${name}`} value={profit[i]} shown={String(profit[i]).replace("-", "−")} min={-3} max={5} onChange={(n) => change({ profit: profit.map((old, k) => (k === i ? n : old)) as Triple })} />
          ))}
          <div className="space-y-1.5 pt-1">
            {cuts.map(({ name }, i) => <Checkbox key={name} checked={used[i]} onChange={(on) => setUsed(used.map((old, k) => (k === i ? on : old)))}>{name}</Checkbox>)}
          </div>
        </div>
      </Columns>
      <Facts
        items={[
          { label: "Corners", value: real.length },
          { label: "Edges", value: shownEdges.length, note: rays ? `${rays} without an end` : undefined },
          { label: "Faces", value: faces.filter(({ cut }) => !isEnd(cut)).length },
          { label: "Best profit", value: endless ? "without end" : Number(value.toFixed(2)) },
        ]}
      />
      <Remark>
        {endless
          ? "The profit grows along an edge that has no end, so no plan is the best."
          : bestReal.length > 1
            ? `${bestReal.length} corners are equally good, and so is everything between them.`
            : `The best corner lies on ${bestReal[0].tight.length} limits: ${bestReal[0].tight.map((cut) => all[cut].name).join(", ")}. ${bestReal[0].tight.length > 3 ? "Three would be enough to fix the point." : "With three unknowns, that is what it takes to fix a point."}`}
      </Remark>
    </Widget>
  );
}

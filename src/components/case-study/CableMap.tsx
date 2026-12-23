import React from "react";
import clsx from "clsx";
import { BLUE, BLUE_FILL, HALO, ORANGE, ORANGE_FILL } from "@/components/kit/Plot";
import { network } from "@/lib/cases/studies/network";
import { type Plan, shown } from "@/lib/cases/study";

type Place = "S" | "A" | "B" | "T";
const AT: Record<Place, [x: number, y: number]> = { S: [40, 120], A: [210, 36], B: [210, 204], T: [380, 120] };
/** In the order of the data of the study. The label stands beside the middle of the cable. */
const CABLES: { key: string; from: Place; to: Place; label: [x: number, y: number]; anchor: "start" | "middle" | "end" }[] = [
  { key: "sa", from: "S", to: "A", label: [112, 64], anchor: "end" },
  { key: "sb", from: "S", to: "B", label: [112, 184], anchor: "end" },
  { key: "at", from: "A", to: "T", label: [308, 64], anchor: "start" },
  { key: "ab", from: "A", to: "B", label: [222, 124], anchor: "start" },
  { key: "bt", from: "B", to: "T", label: [308, 184], anchor: "start" },
];
const { capacity, cost } = network.data;

/** The five cables of the network study. With a plan, each line is as wide as the traffic in it. */
export function CableMap({ plan }: { plan?: Plan }) {
  const loads = CABLES.map(({ key }) => ({ video: Math.max(0, plan?.[`x${key}`] ?? 0), office: Math.max(0, plan?.[`y${key}`] ?? 0) }));
  const texts = CABLES.map((_, i) => (plan ? `${shown(loads[i].video + loads[i].office)} of ${capacity[i]}` : `carries ${capacity[i]}, costs ${cost[i]}`));

  return (
    <svg viewBox="0 0 420 240" role="img" aria-label={`Cables. ${CABLES.map(({ from, to }, i) => `${from} to ${to}: ${texts[i]}.`).join(" ")}`} className="mx-auto w-full max-w-[440px] select-none">
      {CABLES.map(({ key, from, to, label, anchor }, i) => {
        const [[x1, y1], [x2, y2]] = [AT[from], AT[to]];
        const length = Math.hypot(x2 - x1, y2 - y1);
        const [dx, dy] = [(x2 - x1) / length, (y2 - y1) / length];
        const { video, office } = loads[i];
        const [head, tip] = [length - 24, length - 15];
        // Video and office run beside each other, and together they are centered on the cable
        const lane = (width: number, middle: number, className: string) =>
          width > 0 && <line x1={x1 - dy * middle} y1={y1 + dx * middle} x2={x1 + dx * head - dy * middle} y2={y1 + dy * head + dx * middle} strokeWidth={1.6 * width} className={className} />;
        const over = video + office > capacity[i] + 1e-9;
        return (
          <g key={key}>
            <line x1={x1} y1={y1} x2={x1 + dx * head} y2={y1 + dy * head} strokeWidth={1.5} className="stroke-muted" />
            {lane(video, -0.8 * office, BLUE)}
            {lane(office, 0.8 * video, ORANGE)}
            <polygon points={`${x1 + dx * tip},${y1 + dy * tip} ${x1 + dx * head - dy * 5},${y1 + dy * head + dx * 5} ${x1 + dx * head + dy * 5},${y1 + dy * head - dx * 5}`} className="fill-ink" />
            <text x={label[0]} y={label[1]} textAnchor={anchor} className={clsx("fill-ink text-[12px]", over && "font-bold", HALO)}>
              {texts[i]}
              {over && " – too much"}
            </text>
          </g>
        );
      })}
      {(Object.keys(AT) as Place[]).map((name) => (
        <g key={name}>
          <circle cx={AT[name][0]} cy={AT[name][1]} r={14} strokeWidth={2} className="fill-ink stroke-surface" />
          <text x={AT[name][0]} y={AT[name][1] + 4} textAnchor="middle" className="fill-surface text-[12px] font-bold">{name}</text>
        </g>
      ))}
      {plan && (
        <>
          <rect x={6} y={8} width={12} height={8} className={BLUE_FILL} />
          <text x={23} y={16} className="fill-ink text-[11px]">video</text>
          <rect x={6} y={24} width={12} height={8} className={ORANGE_FILL} />
          <text x={23} y={32} className="fill-ink text-[11px]">office park</text>
        </>
      )}
    </svg>
  );
}

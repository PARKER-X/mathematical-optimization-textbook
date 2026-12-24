"use client";

import React, { useState } from "react";
import clsx from "clsx";
import { Slider } from "@/components/kit/Controls";
import { LpPicture } from "@/components/kit/LpPicture";
import { DASHED_INK, Dot, Inside, ORANGE, type Position } from "@/components/kit/Plot";
import { Columns, Facts, Remark, Widget } from "@/components/kit/Widget";
import { closestInPolygon } from "@/lib/or/closest";
import { contour } from "@/lib/or/contour";
import { linearProgram } from "@/lib/or/simplex";

const WORKSHOP = linearProgram("max", [40, 50], [[[2, 1], "<=", 100], [[1, 2], "<=", 80]]);
const REGION: Position[] = [[0, 0], [50, 0], [40, 20], [0, 40]];
const VIEW: [number, number] = [60, 48];
const MOST = 1.5;

/** The workshop with prices that fall with the amount. The reader bends the profit and sees the best plan leave its corner. */
export function BendViz() {
  const [bend, setBend] = useState(0);
  const profit = (x: number, y: number) => (40 - bend * x) * x + (50 - bend * y) * y;
  // Lines of equal profit are circles around the top, so the best plan is the point of the region closest to it
  const top: Position = bend > 0 ? [40 / (2 * bend), 50 / (2 * bend)] : [1e6, 1.25e6];
  const { point, inside } = closestInPolygon(REGION, top);
  const [x, y] = bend === 0 ? [40, 20] : point;
  const best = profit(x, y);
  const place = inside ? "inside" : Math.hypot(x - 40, y - 20) < 1e-6 ? "corner" : "edge";
  const levels = [best, best * 0.85, best * 0.7];
  const number = (value: number) => value.toLocaleString("en-US", { maximumFractionDigits: 1 });

  return (
    <Widget
      title="Bend the profit"
      about="The workshop from the linear chapters. Now each price falls a little with every unit that is sold. The limits stay the same."
      result={{ corner: "in the corner", edge: "on an edge", inside: "inside" }[place]}
      onReset={() => setBend(0)}
      tries={[
        "Move the slider slowly. For a while nothing happens, because the corner is a strong place.",
        "Above 0.25 the best plan leaves the corner and slides along the edge.",
        "Above 0.875 it leaves the edge too. Then no limit matters any more, and there are free hours left.",
      ]}
    >
      <Columns>
        <LpPicture problem={WORKSHOP} view={VIEW} axes={["valves", "pumps"]} label={`The best plan makes ${number(x)} valves and ${number(y)} pumps. It lies ${place === "corner" ? "in a corner" : place === "edge" ? "on an edge" : "inside the region"}.`}>
          {(scale) => (
            <Inside scale={scale}>
              {levels.map((level, i) => contour(profit, level, [0, VIEW[0]], [0, VIEW[1]]).map((piece, k) => (
                <polyline key={`${i} ${k}`} points={scale.points(piece)} strokeWidth={i === 0 ? 2 : 1.25} className={clsx("fill-none", i === 0 ? ORANGE : DASHED_INK)} />
              )))}
              {bend > 0 && <Dot scale={scale} at={top} open label={inside ? undefined : "top of the profit"} />}
              <Dot scale={scale} at={[x, y]} label={`(${number(x)}, ${number(y)})`} below />
            </Inside>
          )}
        </LpPicture>
        <div className="space-y-4">
          <Slider label="Each unit lowers the price by (USD)" value={bend} shown={bend.toFixed(2)} min={0} max={MOST} step={0.05} onChange={(value) => setBend(Number(value.toFixed(2)))} />
          <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-xs text-ink">
            <dt className="text-muted">Profit per valve</dt><dd className="font-mono">40 − {bend.toFixed(2)} · valves</dd>
            <dt className="text-muted">Profit per pump</dt><dd className="font-mono">50 − {bend.toFixed(2)} · pumps</dd>
          </dl>
        </div>
      </Columns>
      <Facts items={[
        { label: "Best profit", value: `${number(best)} USD` },
        { label: "Machining hours free", value: number(100 - 2 * x - y) },
        { label: "Assembly hours free", value: number(80 - x - 2 * y) },
      ]} />
      <Remark>
        {bend === 0 ? "Without a bend, the lines of equal profit are straight, and the best plan is a corner."
          : place === "corner" ? "The lines are curved now, but the corner still sticks out farthest."
          : place === "edge" ? "The best plan is a point where a line of equal profit touches the edge. No corner list would find it."
          : "The top of the profit is allowed. More hours would be worth nothing, because selling more would lower the prices too much."}
      </Remark>
    </Widget>
  );
}

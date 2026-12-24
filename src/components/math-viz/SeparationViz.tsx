"use client";

import React, { useState } from "react";
import clsx from "clsx";
import { Choice, Slider } from "@/components/kit/Controls";
import { BLUE, BLUE_AREA, DASHED_INK, Dot, Inside, ORANGE, Plot, type Position } from "@/components/kit/Plot";
import { Columns, Facts, Remark, Widget } from "@/components/kit/Widget";
import { closestInPolygon } from "@/lib/or/closest";

const SHAPES: Record<"convex" | "dent", { name: string; corners: Position[] }> = {
  convex: { name: "Without dents", corners: [[1, 1], [5, 1], [6, 3], [4, 6], [1, 5]] },
  dent: { name: "With a dent", corners: [[1, 1], [6, 1], [6, 6], [1, 6], [3.5, 3.5]] },
};
const show = (n: number) => String(Number(n.toFixed(2)) + 0).replace("-", "−");

/** A point, the closest point of a region, and the line halfway between them. */
export function SeparationViz() {
  const [kind, setKind] = useState<keyof typeof SHAPES>("convex");
  const [[x, y], setPoint] = useState<Position>([8, 6]);
  const { corners } = SHAPES[kind];
  const { point: near, inside } = closestInPolygon(corners, [x, y]);
  const normal: Position = [x - near[0], y - near[1]];
  const distance = Math.hypot(...normal);
  const limit = normal[0] * (x + near[0]) / 2 + normal[1] * (y + near[1]) / 2;
  const works = !inside && distance > 1e-9 && corners.every(([p, q]) => normal[0] * p + normal[1] * q < limit);
  const middle: Position = [(x + near[0]) / 2, (y + near[1]) / 2];
  const along: Position = distance ? [-normal[1] / distance, normal[0] / distance] : [0, 0];

  return (
    <Widget
      title="A line between a point and a region"
      about="Move the point. The dashed line stands at a right angle, halfway to the closest point of the region."
      result={inside ? "the point is inside" : works ? "separated" : "not separated"}
      onReset={() => { setKind("convex"); setPoint([8, 6]); }}
      tries={[
        "Without dents: put the point anywhere outside. The region always stays on one side of the dashed line.",
        "With a dent: put the point at x = 1.5 and y = 3.5. The closest points are on both sides of it, and no line helps.",
      ]}
    >
      <Columns>
        <Plot x={[0, 10]} y={[0, 9]} names={["x", "y"]} label={`The point (${show(x)}, ${show(y)}) and a region ${SHAPES[kind].name.toLowerCase()}.`} height={394}>
          {(scale) => (
            <Inside scale={scale}>
              <polygon points={scale.points(corners)} strokeWidth={2} className={`${BLUE_AREA} ${BLUE}`} />
              {!inside && <polyline points={scale.points([[middle[0] - 20 * along[0], middle[1] - 20 * along[1]], [middle[0] + 20 * along[0], middle[1] + 20 * along[1]]])} strokeWidth={2} className={clsx("fill-none", DASHED_INK)} />}
              {!inside && <polyline points={scale.points([[x, y], near])} strokeWidth={2} className={clsx("fill-none", ORANGE)} />}
              {!inside && <Dot scale={scale} at={near} open />}
              <Dot scale={scale} at={[x, y]} />
            </Inside>
          )}
        </Plot>
        <div className="space-y-3">
          <Choice label="Region" value={kind} options={{ convex: SHAPES.convex.name, dent: SHAPES.dent.name }} onChange={setKind} />
          <Slider label="x of the point" value={x} shown={show(x)} min={0} max={10} step={0.25} onChange={(n) => setPoint([n, y])} />
          <Slider label="y of the point" value={y} shown={show(y)} min={0} max={9} step={0.25} onChange={(n) => setPoint([x, n])} />
        </div>
      </Columns>
      {!inside && (
        <Facts
          items={[
            { label: "Closest point", value: `(${show(near[0])}, ${show(near[1])})` },
            { label: "Distance", value: show(distance) },
            { label: "The line", value: `${show(normal[0])}x ${normal[1] < 0 ? "−" : "+"} ${show(Math.abs(normal[1]))}y = ${show(limit)}` },
          ]}
        />
      )}
      <Remark>
        {inside
          ? "A point inside cannot be separated from the region."
          : works
            ? "For every point of the region the left side is smaller, and for our point it is larger. One inequality proves that the point does not belong to the region."
            : "The dashed line cuts through the region. For a region with a dent, a point in the dent cannot be cut off by any straight line."}
      </Remark>
    </Widget>
  );
}

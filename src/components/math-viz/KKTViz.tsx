"use client";

import React, { useState } from "react";
import { Slider } from "@/components/kit/Controls";
import { BLUE, BLUE_AREA, Dot, Inside, Plot } from "@/components/kit/Plot";
import { Columns, Facts, Remark, Widget } from "@/components/kit/Widget";
import { fixed } from "@/lib/format";
import { closestPoint } from "@/lib/or/smooth";

const TARGET = [3, 2.5];

export function KKTViz() {
  const [b, setB] = useState(2.2);

  // Minimize (x1 - 3)² + (x2 - 2.5)² subject to x1 + x2 <= b
  const { x, multiplier } = closestPoint(TARGET, [1, 1], b);
  const active = multiplier > 0;
  const room = b - x[0] - x[1];
  const distance = Math.hypot(x[0] - TARGET[0], x[1] - TARGET[1]);

  return (
    <Widget
      title="When does a limit have a price?"
      about="Get as close as possible to the target (3, 2.5) while x₁ + x₂ ≤ b. Change b and watch the multiplier μ."
      result={`μ = ${multiplier.toFixed(2)}`}
      onReset={() => setB(2.2)}
      tries={[
        "Drag b to 5.5 or more. The target itself is allowed, so the limit no longer matters and μ is 0.",
        "Drag b down. μ grows: it is the rate at which the squared distance would fall if b were raised a little.",
      ]}
    >
      <Columns>
        <Plot x={[0, 7]} y={[0, 4.4]} names={["x₁", "x₂"]} height={270} label={`Allowed region x₁ + x₂ ≤ ${b.toFixed(1)}, the target at (3, 2.5), and the closest allowed point at (${x[0].toFixed(2)}, ${x[1].toFixed(2)}).`}>
          {(scale) => (
            <>
              <Inside scale={scale}>
                <polygon points={scale.points([[0, 0], [b, 0], [0, b]])} strokeWidth={2} className={`${BLUE_AREA} ${BLUE}`} />
                {[0.6, 1.3, 2.1].map((radius) => (
                  <ellipse
                    key={radius}
                    cx={scale.x(TARGET[0])}
                    cy={scale.y(TARGET[1])}
                    rx={scale.x(radius) - scale.x(0)}
                    ry={scale.y(0) - scale.y(radius)}
                    strokeDasharray="3 3"
                    className="fill-none stroke-muted"
                  />
                ))}
              </Inside>
              <line x1={scale.x(TARGET[0])} y1={scale.y(TARGET[1])} x2={scale.x(x[0])} y2={scale.y(x[1])} strokeWidth={1.5} className="stroke-ink" />
              <Dot scale={scale} at={[TARGET[0], TARGET[1]]} label={active ? "target" : undefined} open />
              <Dot scale={scale} at={[x[0], x[1]]} label={active ? "closest" : "target reached"} below={active} />
            </>
          )}
        </Plot>
        <div className="space-y-3">
          <Slider label="Limit b" value={b} shown={b.toFixed(1)} min={1} max={6.5} step={0.1} onChange={setB} />
          <Facts
            items={[
              { label: "Closest point", value: `(${x[0].toFixed(2)}, ${x[1].toFixed(2)})` },
              { label: "Room left under the limit", value: fixed(room, 2) },
              { label: "Distance to the target", value: distance.toFixed(2) },
              { label: "Squared distance", value: (distance ** 2).toFixed(2) },
            ]}
          />
        </div>
      </Columns>
      <Remark>
        {active
          ? `The limit is active: there is no room left, and μ = ${multiplier.toFixed(2)}. Raising b a little would lower the squared distance by about ${multiplier.toFixed(2)} per unit.`
          : "The target is allowed, so the limit has no price: μ = 0. At every b, the room left or μ is zero. That is complementary slackness."}
      </Remark>
    </Widget>
  );
}

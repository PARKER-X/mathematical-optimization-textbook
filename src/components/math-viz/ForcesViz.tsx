"use client";

import React, { useState } from "react";
import clsx from "clsx";
import { button, Choice, Slider } from "@/components/kit/Controls";
import { Arrow, BLUE, BLUE_AREA, Dot, Inside, Key, ORANGE, Plot, type Position } from "@/components/kit/Plot";
import { Columns, Facts, Remark, Widget } from "@/components/kit/Widget";
import { closestInPolygon } from "@/lib/or/closest";
import { balance } from "@/lib/or/forces";

/** Inside the circle x² + y² = 25, below the line x + 2y = 10, and not west or south of the base */
const ARC = Array.from({ length: 401 }, (_, i): Position => {
  const angle = (i / 400) * Math.atan2(3, 4);
  return [5 * Math.cos(angle), 5 * Math.sin(angle)];
});
const REGION: Position[] = [[0, 0], ...ARC.slice(0, -1), [4, 3], [0, 5]];
const FIRES = { northeast: [6, 5], north: [3, 6], east: [7, 1], near: [2, 2] } as Record<Fire, Position>;
type Fire = "northeast" | "north" | "east" | "near";
const START = { fire: "northeast" as Fire, at: [1, 4.5] as Position };
const GREEN = "stroke-[#0f766e] dark:stroke-[#2dd4bf]";
const STRETCH = 0.35;

const walls = ([x, y]: Position) => [
  { name: "reach", room: 25 - x * x - y * y, normal: [2 * x, 2 * y] as Position },
  { name: "line", room: 10 - x - 2 * y, normal: [1, 2] as Position },
  { name: "west", room: x, normal: [-1, 0] as Position },
  { name: "south", room: y, normal: [0, -1] as Position },
].filter(({ room, normal }) => room / Math.hypot(...normal) < 2e-3);

export function ForcesViz() {
  const [{ fire, at }, set] = useState(START);
  const goal = FIRES[fire];
  const [x, y] = at;
  const move = (to: Position) => {
    const { point } = closestInPolygon(REGION, to);
    // The corner is a single point, so catch the drone when it is almost there
    set({ fire, at: Math.hypot(point[0] - 4, point[1] - 3) < 0.03 ? [4, 3] : point });
  };
  const pull: Position = [2 * (goal[0] - x), 2 * (goal[1] - y)];
  const touched = walls(at);
  const { pushes, left } = balance(pull, touched.map(({ normal }) => normal));
  const still = Math.hypot(...left) < 0.03;
  const push = (name: string) => pushes[touched.findIndex((wall) => wall.name === name)] ?? 0;
  const end = ([a, b]: Position): Position => [x + STRETCH * a, y + STRETCH * b];
  const step = () => {
    let to = at;
    // A few small steps along the force that is left, so that the walls turn it on the way
    for (let k = 0; k < 6; k++) {
      const here = walls(to);
      const rest = balance([2 * (goal[0] - to[0]), 2 * (goal[1] - to[1])], here.map(({ normal }) => normal)).left;
      to = closestInPolygon(REGION, [to[0] + 0.06 * rest[0], to[1] + 0.06 * rest[1]]).point;
    }
    move(to);
  };
  const show = (value: number) => (Math.abs(value) < 0.005 ? "0" : value.toFixed(2).replace("-", "−"));

  return (
    <Widget
      title="Where does the drone stop?"
      about="The fire pulls the drone. Its range of 5 km and the no-fly line x + 2y = 10 hold it back. Move the drone until no force is left."
      result={still ? "in balance" : "it wants to move"}
      onReset={() => set(START)}
      tries={[
        "Press “Let it move” until it stops. On the way, the walls take away one part of the pull, and the rest slides the drone along.",
        "Change the fire to the north. Now one wall is enough, and it is another one.",
        "With the fire nearby, nothing pushes. The slope is zero there, as it is without any walls.",
      ]}
    >
      <Columns>
        <Plot x={[0, 8]} y={[0, 7]} names={["km east", "km north"]} height={370} label={`The drone is at (${show(x)}, ${show(y)}), and the fire is at (${goal.join(", ")}). ${still ? "All forces are in balance." : "A force is left."}`}>
          {(scale) => (
            <>
              <Inside scale={scale}>
                <polygon points={scale.points(REGION)} strokeWidth={2} className={`${BLUE_AREA} ${BLUE}`} />
                {[1, 2, 3, 4, 5, 6].map((radius) => (
                  <ellipse key={radius} cx={scale.x(goal[0])} cy={scale.y(goal[1])} rx={scale.x(radius) - scale.x(0)} ry={scale.y(0) - scale.y(radius)} strokeDasharray="3 3" strokeOpacity={0.5} className="fill-none stroke-muted" />
                ))}
                <Arrow scale={scale} from={at} to={end(pull)} className={ORANGE} />
                {touched.map(({ name, normal: [a, b] }, i) => pushes[i] > 1e-6 && <Arrow key={name} scale={scale} from={at} to={end([-pushes[i] * a, -pushes[i] * b])} className={BLUE} />)}
                {!still && <Arrow scale={scale} from={at} to={end(left)} className={GREEN} dashed />}
              </Inside>
              <Dot scale={scale} at={goal} label="fire" open />
              <Dot scale={scale} at={at} />
              <Key scale={scale} at={[0.2, 6.7]} lines={[{ name: "pull of the fire", className: ORANGE }, { name: "push of a wall", className: BLUE }, { name: "what is left", className: clsx(GREEN, "[stroke-dasharray:5_4]") }]} />
            </>
          )}
        </Plot>
        <div className="space-y-3">
          <Choice label="Where is the fire?" value={fire} options={{ northeast: "(6, 5)", north: "(3, 6)", east: "(7, 1)", near: "(2, 2)" }} onChange={(value) => set({ fire: value, at })} />
          <Slider label="Drone, km east" value={x} shown={show(x)} min={0} max={5} step={0.05} onChange={(value) => move([value, y])} />
          <Slider label="Drone, km north" value={y} shown={show(y)} min={0} max={5} step={0.05} onChange={(value) => move([x, value])} />
          <button type="button" className={button} onClick={step} disabled={still}>Let it move</button>
        </div>
      </Columns>
      <Facts items={[
        { label: "Squared distance to the fire", value: show(Math.hypot(goal[0] - x, goal[1] - y) ** 2) },
        { label: "Push of the range, μ₁", value: show(push("reach")) },
        { label: "Push of the line, μ₂", value: show(push("line")) },
        { label: "Force left", value: show(Math.hypot(...left)) },
      ]} />
      <Remark>
        {still
          ? touched.length === 0 ? "No wall is touched and the pull is zero. The drone is at the fire."
            : pushes.filter((one) => one > 1e-6).length > 1 ? "Two walls together cancel the pull. Neither could do it alone."
            : "One wall cancels the pull, because the pull is at a right angle to it."
          : touched.length === 0 ? "No wall is touched, so nothing can cancel the pull. This cannot be the best place."
            : "The walls can only push straight away from themselves. What they cannot cancel shows the way to a better place."}
      </Remark>
    </Widget>
  );
}

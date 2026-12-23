"use client";

import React, { useState } from "react";
import clsx from "clsx";
import { button, Choice, Slider } from "@/components/kit/Controls";
import { BLUE, BLUE_FILL, DASHED_INK, HALO, ORANGE, Plot, type Position } from "@/components/kit/Plot";
import { Columns, Facts, Remark, Widget } from "@/components/kit/Widget";
import { bestOrder, cratesOf, DEPOT, routes, STOPS } from "@/lib/cases/studies/routes";
import { usd } from "@/lib/format";

const NAMES = STOPS.map(({ name }) => name);
const VANS = { 1: "Van 1", 2: "Van 2", 3: "Van 3" };
type Van = keyof typeof VANS;
const { room, km: perKm, van: vanPrice, crates } = routes.data;
/** Which van takes each shop when Sam always drives to the nearest shop that still fits */
const SAM = [2, 2, 1, 3, 1];
const LINES = [BLUE, ORANGE, DASHED_INK];
const PLACE: Record<string, Position> = Object.fromEntries(STOPS.map(({ name, at }) => [name, [at[0], at[1]]]));

function planOf(vans: number[], price: number) {
  const tours = [1, 2, 3].map((van) => bestOrder(NAMES.filter((_, i) => vans[i] === van)));
  const km = tours.reduce((sum, tour) => sum + tour.km, 0);
  const used = tours.filter(({ tour }) => tour.length > 0).length;
  const loads = tours.map(({ tour }) => cratesOf(tour.join(""), crates));
  return { tours, km, used, loads, cost: used * price + perKm * km, fits: loads.every((load) => load <= room) };
}

/** Tries all 243 ways to give five shops to three vans */
function bestVans(price: number) {
  let best = { vans: SAM, cost: Infinity };
  for (let code = 0; code < 3 ** NAMES.length; code++) {
    const vans = NAMES.map((_, i) => (Math.floor(code / 3 ** i) % 3) + 1);
    const { cost, fits } = planOf(vans, price);
    if (fits && cost < best.cost) best = { vans, cost };
  }
  return best;
}

/** A way along the streets: first east or west, then north or south */
const along = (places: Position[]) => places.flatMap((place, i): Position[] => (i === 0 ? [place] : [[place[0], places[i - 1][1]], place]));

export function RouteMap() {
  const [vans, setVans] = useState(SAM);
  const [price, setPrice] = useState(vanPrice);
  const { tours, km, used, loads, cost, fits } = planOf(vans, price);
  const best = bestVans(price);
  const depot: Position = [DEPOT[0], DEPOT[1]];

  return (
    <Widget
      title="Plan the morning by hand"
      about="Choose a van for each shop. Each van then drives its shops in the shortest order, along streets that run only north to south and east to west."
      result={fits ? usd(cost) : "Too much for one van"}
      onReset={() => {
        setVans(SAM);
        setPrice(vanPrice);
      }}
      tries={[
        "The figure opens with Sam’s way. It needs three vans and 74 kilometers.",
        "Find a plan with only two vans. There is exactly one way to split the shops, because both vans have to be full.",
        "Lower the price of a van to 0, and look at the best plan again. Three short tours need 48 kilometers, two full ones 50.",
      ]}
    >
      <Columns>
        <Plot x={[-7, 8]} y={[-6, 7]} names={["km east", "km north"]} height={360} label={`Map with a depot and five shops. ${tours.map(({ tour }, i) => (tour.length ? `Van ${i + 1} drives to ${tour.join(", ").toUpperCase()}.` : "")).join(" ")}`}>
          {(scale) => (
            <>
              {tours.map(({ tour }, i) => {
                if (tour.length === 0) return null;
                // Slightly beside each other, so two vans in the same street can both be seen
                const shift = (i - 1) * 3;
                return (
                  <polyline
                    key={i}
                    transform={`translate(${shift} ${shift})`}
                    points={scale.points(along([depot, ...tour.map((name) => PLACE[name]), depot]))}
                    strokeWidth={2.5}
                    strokeLinejoin="round"
                    className={clsx("fill-none", LINES[i])}
                  />
                );
              })}
              <rect x={scale.x(0) - 7} y={scale.y(0) - 7} width={14} height={14} strokeWidth={2} className="fill-ink stroke-surface" />
              <text x={scale.x(0) + 11} y={scale.y(0) + 17} className={clsx("fill-ink text-[11px] font-semibold", HALO)}>Depot</text>
              {STOPS.map(({ name, at, crates: load }) => (
                <g key={name}>
                  <circle cx={scale.x(at[0])} cy={scale.y(at[1])} r={7} strokeWidth={2} className={clsx(BLUE_FILL, "stroke-surface")} />
                  <text x={scale.x(at[0])} y={scale.y(at[1]) - 12} textAnchor={name === "a" ? "end" : name === "d" ? "start" : "middle"} className={clsx("fill-ink text-[11px] font-semibold", HALO)}>{name.toUpperCase()}: {load}</text>
                </g>
              ))}
            </>
          )}
        </Plot>
        <div className="space-y-3">
          {STOPS.map(({ name, crates: load }, i) => (
            <Choice key={name} label={`Shop ${name.toUpperCase()}, ${load} crates`} value={String(vans[i]) as `${Van}`} options={VANS as Record<`${Van}`, string>} onChange={(van) => setVans(vans.map((old, j) => (j === i ? Number(van) : old)))} />
          ))}
        </div>
      </Columns>
      <Facts
        items={[
          ...tours.map(({ tour, km: length }, i) => ({
            label: `Van ${i + 1}${["", "", " (dashed)"][i]}`,
            value: tour.length ? tour.join("-").toUpperCase() : "stays",
            note: tour.length ? `${loads[i]} of ${room} crates, ${length} km` : undefined,
          })),
          { label: "Together", value: `${km} km`, note: `${used} ${used === 1 ? "van" : "vans"}` },
        ]}
      />
      <Slider label="Price of sending a van out" value={price} shown={usd(price)} min={0} max={100} step={5} onChange={setPrice} />
      <Remark>
        {used} times {usd(price)} and {km} times {usd(perKm)} make {usd(cost)}.{" "}
        {!fits ? `A van holds only ${room} crates, so this plan does not work.` : cost === best.cost ? "No plan is cheaper." : `The best plan costs ${usd(best.cost)}.`}
      </Remark>
      <button type="button" onClick={() => setVans(best.vans)} className={`${button} print:hidden`}>Show the best plan</button>
    </Widget>
  );
}

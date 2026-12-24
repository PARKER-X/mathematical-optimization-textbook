"use client";

import React, { useState } from "react";
import clsx from "clsx";
import { button, Choice, Slider } from "@/components/kit/Controls";
import { BLUE, Dot, Inside, Key, ORANGE, Plot, type Position } from "@/components/kit/Plot";
import { Columns, Facts, Remark, Widget } from "@/components/kit/Widget";
import { fixed } from "@/lib/format";
import { randomNumbers } from "@/lib/or/queue";
import { safestMix, type Two, winnings } from "@/lib/or/rivals";

type Name = "trucks" | "clear" | "coins";
const GAMES: Record<Name, [Two, Two]> = {
  trucks: [[4, 1], [2, 5]],
  clear: [[4, 3], [1, 2]],
  coins: [[1, -1], [-1, 1]],
};
const START = { name: "trucks" as Name, percent: 80, days: 0, won: 0 };
const signed = (value: number, digits = 0) => fixed(value, digits).replace("-", "−");

export function MixViz() {
  const [{ name, percent, days, won }, set] = useState(START);
  const game = GAMES[name];
  const p = percent / 100;
  const lines = winnings(game, p);
  const safe = Math.min(...lines);
  const best = safestMix(game);
  const answer = lines[0] < lines[1] ? "park" : lines[0] > lines[1] ? "beach" : "either one";
  const [low, high] = name === "coins" ? [-1.5, 1.5] : [0, 6];
  const play = () => {
    const random = randomNumbers(days + 1);
    let sum = 0;
    // Rival: knows the mix, but not where you go today
    for (let day = 0; day < 100; day++) sum += game[random() < p ? 0 : 1][answer === "park" ? 0 : answer === "beach" ? 1 : Math.floor(2 * random())];
    set({ name, percent, days: days + 100, won: won + sum });
  };

  return (
    <Widget
      title="Can you be predicted?"
      about="Each morning you drive your truck to the park or to the beach, and so does a rival. The table shows how many hundred guests you win from them. The rival has watched you for a long time and knows how often you go where, but not where you go today."
      result={`${signed(safe, 2)} for sure`}
      onReset={() => set(START)}
      tries={[
        "Go to the park every day, and then to the beach every day. What does the rival do, and what do you win?",
        "Find the mix with the highest lower line. What is special about the two lines there?",
        "Play 100 days with it. Then look at the other two games. In which one do you not need chance at all?",
      ]}
    >
      <Choice label="Game" value={name} options={{ trucks: "two trucks", clear: "a clear case", coins: "matching coins" }} onChange={(value) => set({ ...START, name: value })} />
      <Columns>
        <Plot x={[0, 1]} y={[low, high]} names={["part of days at the park", "guests, in hundreds"]} height={250} label={`With ${percent}% of the days at the park, you win ${signed(lines[0], 2)} if the rival is at the park and ${signed(lines[1], 2)} if the rival is at the beach.`}>
          {(scale) => (
            <>
              <Inside scale={scale}>
                <polyline points={scale.points(Array.from({ length: 101 }, (_, i): Position => [i / 100, Math.min(...winnings(game, i / 100))]))} strokeWidth={9} className="fill-none stroke-ink opacity-20" />
                {[BLUE, ORANGE].map((color, j) => <polyline key={color} points={scale.points([[0, game[1][j]], [1, game[0][j]]])} strokeWidth={2.25} className={clsx("fill-none", color)} />)}
              </Inside>
              <Dot scale={scale} at={[p, safe]} label="you" below />
              <Key scale={scale} at={[0.3, high * 0.97]} lines={[{ name: "rival at the park", className: BLUE }, { name: "rival at the beach", className: ORANGE }]} />
            </>
          )}
        </Plot>
        <div className="space-y-3">
          <table className="w-full text-center font-mono text-sm">
            <caption className="sr-only">Guests won, in hundreds</caption>
            <thead><tr className="border-b border-hairline"><th scope="col" className="py-1 text-left font-sans text-xs font-semibold">you, rival</th><th scope="col" className="font-sans text-xs font-semibold">park</th><th scope="col" className="font-sans text-xs font-semibold">beach</th></tr></thead>
            <tbody>{["park", "beach"].map((place, i) => <tr key={place} className="border-b border-hairline"><th scope="row" className="py-1 text-left font-sans text-xs font-normal">{place}</th><td>{signed(game[i][0])}</td><td>{signed(game[i][1])}</td></tr>)}</tbody>
          </table>
          <Slider label="You go to the park" value={percent} shown={`${percent}% of days`} min={0} max={100} step={5} onChange={(value) => set({ name, percent: value, days: 0, won: 0 })} />
          <button type="button" className={button} onClick={play}>Play 100 days</button>
        </div>
      </Columns>
      <Facts items={[
        { label: "The rival goes to", value: answer === "park" || answer === "beach" ? `the ${answer}` : answer },
        { label: "You win on average", value: signed(safe, 2) },
        { label: "Played", value: days === 0 ? "no day yet" : `${days} days: ${signed(won / days, 2)}` },
      ]} />
      <Remark>{Math.abs(safe - best.value) < 1e-9 ? (best.p === 0 || best.p === 1 ? "The best answer is one place, always. The rival may even know it: it does not help them." : "This is the safest mix. The rival wins nothing by knowing it, because both answers give the same.") : "The rival uses your habit. Move the point along the gray line to its top."}</Remark>
    </Widget>
  );
}

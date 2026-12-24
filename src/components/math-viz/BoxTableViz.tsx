"use client";

import React, { useState } from "react";
import clsx from "clsx";
import { button } from "@/components/kit/Controls";
import { Columns, Remark, Widget } from "@/components/kit/Widget";
import { boxTable, traceBox } from "@/lib/or/stages";

const ITEMS = [{ weight: 1, value: 1 }, { weight: 3, value: 4 }, { weight: 4, value: 5 }, { weight: 5, value: 7 }];
const ROOM = 7;
const TABLE = boxTable(ITEMS, ROOM);
const { cells: WAY, taken: TAKEN } = traceBox(ITEMS, TABLE);
const CELLS = ITEMS.length * (ROOM + 1);
const START = { done: 0, wrong: "" };
/** The reader fills the cells row by row. The number says how many are done. */
const cellOf = (done: number): [row: number, room: number] => [1 + Math.floor(done / (ROOM + 1)), done % (ROOM + 1)];

export function BoxTableViz() {
  const [{ done, wrong }, set] = useState(START);
  const full = done === CELLS;
  const [row, room] = cellOf(done);
  const { weight, value } = ITEMS[row - 1] ?? ITEMS[0];
  const leave = full ? 0 : TABLE[row - 1][room];
  const rest = room - weight;
  const take = !full && rest >= 0 ? value + TABLE[row - 1][rest] : null;
  const answer = (guess: "leave" | "take") => {
    const right = Math.max(leave, take ?? 0);
    const mine = guess === "leave" ? leave : take!;
    if (mine === right) set({ done: done + 1, wrong: "" });
    else set({ done, wrong: guess === "leave" ? `Leaving item ${row} gives only ${leave}. Taking it gives more.` : `Taking item ${row} gives only ${mine}. Without it you have more.` });
  };
  const nextRow = () => set({ done: row * (ROOM + 1), wrong: "" });

  return (
    <Widget
      title="Fill the table"
      about="A box holds 7 kg. Each cell asks: what is the best value with only the first items, and with only this much room? Decide for each cell whether to take the new item."
      result={full ? "best value 9" : `${done} of ${CELLS} cells`}
      onReset={() => set(START)}
      tries={[
        "Fill the row of item 2 by yourself. Which two cells of the row above do you look at each time?",
        "Fill the rest. Which cell shows for the first time that items 2 and 3 fit together?",
        "When the table is full, follow the marked cells from the last one back to the top. Where the number changes, the item was taken.",
      ]}
    >
      <div className="overflow-x-auto">
        <table className="w-full text-center font-mono text-xs sm:text-sm">
          <caption className="sr-only">Best value for the first items and each amount of room</caption>
          <thead>
            <tr className="border-b border-hairline">
              <th scope="col" className="py-1.5 pr-2 text-left font-sans font-semibold">Items, room in kg</th>
              {TABLE[0].map((_, w) => <th key={w} scope="col" className="px-1 font-semibold sm:px-1.5">{w}</th>)}
            </tr>
          </thead>
          <tbody>
            {TABLE.map((values, i) => (
              <tr key={i} className="border-b border-hairline">
                <th scope="row" className="whitespace-nowrap py-1.5 pr-2 text-left font-sans font-normal">{i === 0 ? "none" : <><b>{i}</b> ({ITEMS[i - 1].weight} kg, {ITEMS[i - 1].value})</>}</th>
                {values.map((best, w) => {
                  const known = i === 0 || (i - 1) * (ROOM + 1) + w < done;
                  const now = !full && i === row && w === room;
                  const used = !full && i === row - 1 && (w === room || w === rest);
                  const way = full && WAY.some(([a, b]) => a === i && b === w);
                  return (
                    <td key={w} className={clsx("px-1 sm:px-1.5", now && "outline outline-2 -outline-offset-2 outline-ink", used && "bg-[#257de0]/20 dark:bg-[#338ced]/30", way && "bg-[#f47230]/25 font-bold dark:bg-[#e76624]/35")}>
                      {known ? best : now ? "?" : ""}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {full ? (
        <Remark>The box is worth {TABLE[ITEMS.length][ROOM]} with the items {TAKEN.map((i) => i + 1).join(" and ")}. The marked cells show the way back: the number changes where an item was taken, and then the way moves left by its weight.</Remark>
      ) : (
        <Columns>
          <div className="space-y-2">
            <p className="text-sm text-ink">Item {row} weighs {weight} kg and is worth {value}. There is room for {room} kg.</p>
            <div className="flex flex-wrap gap-1.5">
              <button type="button" className={button} onClick={() => answer("leave")}>Leave it: {leave}</button>
              <button type="button" className={button} disabled={take === null} onClick={() => answer("take")}>{take === null ? "Too heavy" : `Take it: ${value} + ${TABLE[row - 1][rest]} = ${take}`}</button>
              <button type="button" className={button} onClick={nextRow}>Fill this row</button>
            </div>
          </div>
          <Remark>{wrong || (take === null ? "The item does not fit. The value comes from the cell above." : `If you take it, ${rest} kg remain for the items before it. The best value for that is already in the table.`)}</Remark>
        </Columns>
      )}
    </Widget>
  );
}

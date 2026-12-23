import type { Bar, Job, Piece, Unit } from "./api.ts";
import { readCount, readLength, readPrice, writeLength, writePrice } from "./lengths.ts";

/** What stands in the boxes of the form: text, exactly as typed. It becomes a job only when it is sent. */
export type Row = Record<string, string>;
export type Draft = { unit: Unit; blade: string; pieces: Row[]; bars: Row[] };

export const PIECE = ["name", "length", "quantity"];
export const BAR = ["name", "length", "price", "available"];

const empty = (row: Row) => Object.values(row).every((text) => !text.trim());

export function toDraft({ unit, blade, pieces, bars }: Job): Draft {
  return {
    unit,
    blade: blade ? writeLength(blade, unit) : "0",
    pieces: pieces.map((p) => ({ name: p.name, length: writeLength(p.length, unit), quantity: String(p.quantity) })),
    bars: bars.map((b) => ({
      name: b.name,
      length: writeLength(b.length, unit),
      price: writePrice(b.price),
      available: b.available === null ? "" : String(b.available),
    })),
  };
}

/** The job, or one sentence about the first box that cannot be read. */
export function toJob(draft: Draft): Job | string {
  const { unit } = draft;
  const finest = unit === "in" ? "a length such as 45 1/2, to the nearest 1/64" : "a length such as 1250 or 3.2";
  const blade = draft.blade.trim() === "0" ? 0 : readLength(draft.blade, unit);
  if (blade === null) return `The saw blade needs ${finest}, or 0.`;

  const pieces: Piece[] = [];
  for (const row of draft.pieces.filter((row) => !empty(row))) {
    const [name, length, quantity] = [row.name.trim(), readLength(row.length, unit), readCount(row.quantity)];
    if (!name) return "Every piece needs a name.";
    if (length === null) return `${name} needs ${finest}.`;
    if (!quantity) return `How many of ${name} do you need?`;
    pieces.push({ name, length, quantity });
  }
  const bars: Bar[] = [];
  for (const row of draft.bars.filter((row) => !empty(row))) {
    const [name, length, price] = [row.name.trim(), readLength(row.length, unit), readPrice(row.price)];
    const available = row.available.trim() ? readCount(row.available) : null;
    if (!name) return "Every bar needs a name.";
    if (length === null) return `${name} needs ${finest}.`;
    if (price === null) return `${name} needs a price. An offcut that is paid for costs 0.`;
    if (row.available.trim() && available === null) return `How many of ${name} are there? Leave it empty if you can buy more.`;
    bars.push({ name, length, price, available });
  }
  if (!pieces.length) return "Add at least one piece.";
  if (!bars.length) return "Add at least one bar to cut from.";
  return { unit, blade, pieces, bars };
}

/** Cells copied from a spreadsheet, put into the table from the given row on. Null if it is only one cell. */
export function paste(text: string, rows: Row[], at: number, columns: string[]): Row[] | null {
  const lines = text.replace(/\r/g, "").replace(/\n+$/, "").split("\n").map((line) => line.split("\t"));
  if (lines.length === 1 && lines[0].length === 1) return null;
  const result = [...rows];
  lines.forEach((cells, i) => {
    result[at + i] = Object.fromEntries(columns.map((column, k) => [column, (cells[k] ?? rows[at + i]?.[column] ?? "").trim()]));
  });
  return result;
}

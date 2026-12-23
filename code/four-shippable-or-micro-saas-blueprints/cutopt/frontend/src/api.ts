/** The same shapes as in backend/shapes.py. Lengths are whole steps, prices whole cents. */
export type Unit = "in" | "mm";
export type Piece = { name: string; length: number; quantity: number };
export type Bar = { name: string; length: number; price: number; available: number | null };
export type Job = { unit: Unit; blade: number; pieces: Piece[]; bars: Bar[] };
export type Cut = { bar: number; counts: number[]; times: number };
export type Plan = { cuts: Cut[]; missing: number[]; cost: number; lowest: number | null; best: boolean; by_hand: number | null };
export type CutList = { id: string; name: string; job: Job; plan: Plan | null; version: number };
export type Line = { id: string; name: string; updated_at: number };
export type Account = { email: string; paid: boolean; plans_left: number | null };

/** Everything the screens need from outside. They get it as an argument, so tests can hand them something else. */
export interface Api {
  me(): Promise<Account>;
  enter(how: "sign in" | "sign up", email: string, password: string): Promise<void>;
  leave(): Promise<void>;
  lists(): Promise<Line[]>;
  open(id: string): Promise<CutList>;
  save(list: { id?: string; name: string; job: Job; version: number }): Promise<CutList>;
  remove(id: string): Promise<void>;
  plan(id: string): Promise<CutList>;
}

export class Refused extends Error {
  readonly status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

async function send<T>(method: string, path: string, body?: object): Promise<T> {
  const reply = await fetch(`/api/${path}`, {
    method,
    headers: body && { "Content-Type": "application/json" },
    body: body && JSON.stringify(body),
  }).catch(() => {
    throw new Refused(0, "The server cannot be reached. Is the computer online?");
  });
  const answer = reply.status === 204 ? undefined : await reply.json().catch(() => undefined);
  if (!reply.ok) throw new Refused(reply.status, answer?.detail ?? "Something went wrong on the server. Please try again.");
  return answer as T;
}

export const server: Api = {
  me: () => send("GET", "session"),
  enter: (how, email, password) => send("POST", how === "sign up" ? "accounts" : "session", { email, password }),
  leave: () => send("DELETE", "session"),
  lists: () => send("GET", "cut-lists"),
  open: (id) => send("GET", `cut-lists/${id}`),
  save: ({ id, ...list }) => (id ? send("PUT", `cut-lists/${id}`, list) : send("POST", "cut-lists", list)),
  remove: (id) => send("DELETE", `cut-lists/${id}`),
  plan: (id) => send("POST", `cut-lists/${id}/plan`),
};

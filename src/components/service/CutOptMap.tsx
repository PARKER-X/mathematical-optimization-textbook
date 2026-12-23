import React from "react";

const PARTS = [
  { name: "The screen", folder: "frontend/", made: "React, in the customer’s browser", knows: "how people write lengths" },
  { name: "The backend", folder: "backend/", made: "FastAPI and Pydantic, on the server", knows: "who you are, and which lists are yours" },
  { name: "The optimizer", folder: "optimization/", made: "Python with HiGHS, inside the same program", knows: "how to cut bars, and nothing else" },
];
const BETWEEN = [
  ["a cut list, as JSON", "a plan, as JSON"],
  ["a Job", "a Plan"],
];

function Arrow({ there, back }: { there: string; back: string }) {
  return (
    <div className="flex flex-col items-center justify-center py-1 text-center text-[11px] leading-snug text-muted">
      <span>{there}</span>
      <span aria-hidden className="font-mono text-base leading-none text-ink">
        <span className="hidden md:inline print:inline">⇄</span>
        <span className="md:hidden print:hidden">⇅</span>
      </span>
      <span>{back}</span>
    </div>
  );
}

function Part({ name, folder, made, knows }: (typeof PARTS)[number]) {
  return (
    <div className="rounded border-[1.5px] border-[var(--border-color)] bg-[var(--bg-subtle)] p-3">
      <p className="text-sm font-bold text-ink">{name}</p>
      <p className="font-mono text-[11px] text-ink">{folder}</p>
      <p className="mt-1.5 text-xs text-muted">{made}</p>
      <p className="mt-1.5 text-xs text-ink">Knows {knows}.</p>
    </div>
  );
}

/** The parts of CutOpt and what they hand each other */
export function CutOptMap() {
  const [screen, backend, optimizer] = PARTS;
  return (
    <figure className="not-prose brutal-card my-7 p-4 sm:p-5 print:break-inside-avoid">
      <div className="grid gap-2 md:grid-cols-[1fr_5.5rem_1fr_4rem_1fr] print:grid-cols-[1fr_5.5rem_1fr_4rem_1fr]">
        <Part {...screen} />
        <Arrow there={BETWEEN[0][0]} back={BETWEEN[0][1]} />
        <div>
          <Part {...backend} />
          <div className="py-1 text-center text-[11px] text-muted">
            <span aria-hidden className="font-mono text-base leading-none text-ink">⇅</span> four tables
          </div>
          <div className="rounded border-[1.5px] border-dashed border-[var(--border-color)] p-3">
            <p className="text-sm font-bold text-ink">The database</p>
            <p className="mt-1 text-xs text-muted">PostgreSQL on the server, one SQLite file on your computer</p>
          </div>
        </div>
        <Arrow there={BETWEEN[1][0]} back={BETWEEN[1][1]} />
        <Part {...optimizer} />
      </div>
      <figcaption className="mt-3 border-t border-hairline pt-2.5 text-xs text-muted">
        The parts of CutOpt. Backend and optimizer are one program, so there are two things to run: that program and the database.
      </figcaption>
    </figure>
  );
}

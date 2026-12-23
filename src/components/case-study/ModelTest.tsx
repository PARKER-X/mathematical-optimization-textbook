"use client";

import React, { useEffect, useRef, useState } from "react";
import { button } from "@/components/kit/Controls";
import { ProblemEditor } from "@/components/kit/ProblemEditor";
import { Remark, Widget } from "@/components/kit/Widget";
import type { Report } from "@/lib/cases/check-model";
import { check } from "@/lib/cases/client";
import { type StudyName, studyOf } from "@/lib/cases/studies";
import { nameOf } from "@/lib/cases/study";
import { readModel } from "@/lib/solver/read";

const HELP = "First the objective, for example “max 3x + 2y”. Then one limit per line, with a name in front if you like. Variables are at least zero.";
const KIND = /^\s*(whole|yesno|free)\b/i;

/** A part of the model that the reader can ask for */
interface Piece {
  name: string;
  hint: string;
  lines: string[];
}

function piecesOf(name: StudyName): Piece[] {
  const study = studyOf(name);
  const { goal, rules, kinds } = study.model!(study.data);
  const max = study.value.goal === "max";
  return [
    { name: "The goal", hint: `Start with “${study.value.goal}”. Then write each name with what one more of it ${max ? "brings, and subtract what it costs" : "costs"}.`, lines: [goal] },
    ...rules,
    ...(kinds.length ? [{ name: "Whole numbers", hint: "Last of all, say which variables are whole numbers (“whole x, y”) and which are only 0 or 1 (“yesno a, b”).", lines: kinds }] : []),
  ];
}

/** Puts lines where they belong: the goal first, whole numbers last, and no line twice */
function add(text: string, piece: Piece) {
  const old = text.split("\n").filter((line) => line.trim());
  const isGoal = /^\s*(max|min)/i;
  if (piece.name === "The goal") return [...piece.lines, ...old.filter((line) => !isGoal.test(line))].join("\n");
  if (KIND.test(piece.lines[0])) return [...old.filter((line) => !KIND.test(line)), ...piece.lines].join("\n");
  const names = piece.lines.map(nameOf);
  const kept = old.filter((line) => !names.includes(nameOf(line)));
  const end = kept.findIndex((line) => KIND.test(line));
  return (end < 0 ? [...kept, ...piece.lines] : [...kept.slice(0, end), ...piece.lines, ...kept.slice(end)]).join("\n");
}

export function ModelTest({ study: name }: { study: StudyName }) {
  const study = studyOf(name);
  const pieces = piecesOf(name);
  const start = study.longGoal ? pieces[0].lines[0] : "";
  const [text, setText] = useState(start);
  const [tested, setTested] = useState<{ text: string; report: Report } | null>(null);
  const [asked, setAsked] = useState<string | null>(null);
  const [running, setRunning] = useState(false);
  const [trouble, setTrouble] = useState<string | null>(null);
  const stop = useRef<(() => void) | null>(null);
  useEffect(() => () => stop.current?.(), []);

  const read = readModel(text);
  const empty = text.trim() === "";
  const error = !empty && "error" in read ? read.error : null;
  const report = tested?.report;
  const old = tested !== null && tested.text !== text;
  const piece = pieces.find((one) => one.name === asked);

  const halt = () => {
    stop.current?.();
    stop.current = null;
    setRunning(false);
  };
  const edit = (next: string) => {
    halt();
    setText(next);
  };
  const run = () => {
    halt();
    setTrouble(null);
    setRunning(true);
    stop.current = check({ study: name, text }, (reply) => {
      stop.current = null;
      setRunning(false);
      if (reply.type === "checked") setTested({ text, report: reply.report });
      else setTrouble(reply.message);
    }).stop;
  };

  const status = running ? "Testing…" : empty ? "Nothing written yet" : error ? "Not readable yet" : !report || old ? "Press Test" : report.same ? "Same as the case" : "Not the same yet";

  return (
    <Widget
      title="Write the model yourself"
      about="A solver compares your model with the case. It does not look at how you wrote it, only at which plans it allows and what they are worth. Every correct model passes."
      result={status}
      onReset={() => {
        edit(start);
        setTested(null);
        setAsked(null);
        setTrouble(null);
      }}
      tries={[
        "Write only the goal and test it. Read which plan the model likes best, and ask what makes it impossible.",
        "Get to a model that passes. Then delete one line, test again, and read which plan slips through.",
        "Write one of the limits in another way, for example with everything multiplied by two. It still passes.",
      ]}
    >
      <dl className="grid gap-x-5 gap-y-1 text-xs text-ink sm:grid-cols-2 md:grid-cols-3 print:grid-cols-3">
        {Object.entries(study.labels).map(([variable, label]) => (
          <div key={variable} className="flex gap-2">
            <dt className="w-10 shrink-0 font-mono font-semibold">{variable}</dt>
            <dd className="text-muted">{label}</dd>
          </div>
        ))}
      </dl>

      <div className="grid gap-5 md:grid-cols-2 print:hidden">
        <div className="min-w-0 space-y-3">
          <ProblemEditor text={text} error={error} help={HELP} presets={[]} onEdit={edit} />
          <div className="flex flex-wrap items-center gap-2">
            <button type="button" onClick={run} disabled={empty || error !== null || running} className="rounded border border-[var(--border-color)] bg-[#5eead4] px-4 py-1.5 text-xs font-bold text-slate-950 disabled:opacity-50">
              Test
            </button>
            {running && <button type="button" onClick={halt} className={button}>Stop</button>}
            <span className="text-[11px] text-muted">The first test downloads 1.4 MB.</span>
          </div>
        </div>

        <div className="min-w-0 space-y-4">
          <div aria-live="polite" className={`space-y-2 text-[13px] leading-relaxed text-ink ${old || running ? "opacity-50" : ""}`}>
            {trouble && <p className="font-semibold text-red-700 dark:text-red-400">{trouble}</p>}
            {!report && !trouble && <p className="text-muted">Write a first line and test it. An unfinished model is fine: the test tells you what it would do.</p>}
            {report && (
              <>
                <p className="font-semibold">{report.headline}</p>
                {report.findings.map((one) => <p key={one}>{one}</p>)}
                {report.notes.map((one) => <p key={one} className="text-muted">{one}</p>)}
                {report.own && <p>Best plan of your model: {report.own.text}. {study.value.label}: {report.own.value}.</p>}
              </>
            )}
          </div>

          <div className="space-y-2 border-t border-hairline pt-3 text-xs text-ink">
            <p>Help with one part</p>
            <div className="flex flex-wrap gap-1.5">
              {pieces.map((one) => (
                <button key={one.name} type="button" aria-expanded={one.name === asked} onClick={() => setAsked(one.name === asked ? null : one.name)} className={button}>
                  {one.name}
                  {!old && report?.missing.includes(one.name) && <span className="font-normal text-muted"> (missing)</span>}
                </button>
              ))}
            </div>
            {piece && (
              <div className="space-y-2">
                <Remark>{piece.hint}</Remark>
                <button type="button" onClick={() => edit(add(text, piece))} className={button}>Write it for me</button>
              </div>
            )}
          </div>
        </div>
      </div>
    </Widget>
  );
}

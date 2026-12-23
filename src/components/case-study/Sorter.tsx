"use client";

import React, { useState } from "react";
import { button, Choice } from "@/components/kit/Controls";
import { Remark, Widget } from "@/components/kit/Widget";
import type { Part } from "@/lib/cases/study";

interface SorterProps {
  title: string;
  about: string;
  /** What the reader answers for each item */
  question: string;
  roles: Record<string, string>;
  parts: Part[];
  tries: string[];
}

/** One item after the other: the reader says what it is, reads why, and the list below grows. */
export function Sorter({ title, about, question, roles, parts, tries }: SorterProps) {
  const [picks, setPicks] = useState<(string | null)[]>(() => parts.map(() => null));
  const [at, setAt] = useState(0);
  const { text, role, why } = parts[at];
  const pick = picks[at];
  const sorted = picks.filter((one) => one !== null).length;

  return (
    <Widget
      title={title}
      about={about}
      result={`${sorted} of ${parts.length} sorted`}
      onReset={() => {
        setPicks(parts.map(() => null));
        setAt(0);
      }}
      tries={tries}
    >
      <div className="space-y-3 print:hidden">
        <p className="min-h-16 border-l-4 border-[#5eead4] pl-3 text-[15px] leading-relaxed text-ink">{text}</p>
        <Choice label={question} value={pick ?? ""} options={roles} onChange={(next) => setPicks(picks.map((old, i) => (i === at ? next : old)))} />
        <div aria-live="polite" className="min-h-20">
          {pick && (
            <Remark>
              {pick === role ? `We say the same: ${lower(roles[role])}. ` : `We put it under “${lower(roles[role])}”. `}
              {why}
            </Remark>
          )}
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={() => setAt(at - 1)} disabled={at === 0} className={`${button} disabled:opacity-40`}>Back</button>
          <button type="button" onClick={() => setAt(at + 1)} disabled={at === parts.length - 1} className={`${button} disabled:opacity-40`}>Next</button>
          {sorted < parts.length && (
            <button type="button" onClick={() => setPicks(parts.map((part, i) => picks[i] ?? part.role))} className={button}>Show how we sorted all</button>
          )}
        </div>
      </div>

      {sorted > 0 && (
        <dl className="space-y-3 text-xs text-ink print:hidden">
          {Object.entries(roles).map(([key, name]) => {
            const here = parts.flatMap((part, i) => (part.role === key && picks[i] ? [i] : []));
            return here.length > 0 && (
              <div key={key} className="grid gap-x-4 gap-y-1 border-t border-hairline pt-2 sm:grid-cols-[10rem_1fr]">
                <dt className="font-semibold">{name}</dt>
                <dd>
                  <ul className="space-y-1">
                    {here.map((i) => (
                      <li key={i}>
                        <button type="button" onClick={() => setAt(i)} aria-current={i === at} className="text-left leading-relaxed underline-offset-2 hover:underline">{parts[i].text}</button>
                      </li>
                    ))}
                  </ul>
                </dd>
              </div>
            );
          })}
        </dl>
      )}

      <ul className="hidden space-y-2 text-xs text-ink print:block">
        {parts.map((part) => (
          <li key={part.text}>
            {part.text} <strong>{roles[part.role]}.</strong> {part.why}
          </li>
        ))}
      </ul>
    </Widget>
  );
}

const lower = (text: string) => text[0].toLowerCase() + text.slice(1);

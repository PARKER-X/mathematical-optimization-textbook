"use client";

import React, { useMemo, useState } from "react";
import { createPortal } from "react-dom";
import type { Api, CutList } from "../../../code/four-shippable-or-micro-saas-blueprints/cutopt/frontend/src/api";
import { Editor } from "../../../code/four-shippable-or-micro-saas-blueprints/cutopt/frontend/src/Editor";
import { Widget } from "@/components/kit/Widget";
import { fullCuts, modelOf, planFrom, TOO_MANY } from "@/lib/cutting/plan";
import { solve } from "@/lib/solver/client";

/** Keeps one list in memory and plans it in a worker of this page. The real screen gets an Api that asks the server. */
function inThisPage(first: CutList): Pick<Api, "save" | "plan"> {
  let list = first;
  return {
    async save({ name, job }) {
      const same = JSON.stringify(job) === JSON.stringify(list.job);
      return (list = { ...list, name, job, plan: same ? list.plan : null, version: list.version + 1 });
    },
    plan: () =>
      new Promise((resolve, reject) => {
        const { job } = list;
        const tooLong = job.pieces.find(({ length }) => job.bars.every((bar) => bar.length < length));
        if (tooLong) return reject(new Error(`${tooLong.name} is longer than every bar`));
        const cuts = fullCuts(job);
        if (!cuts) return reject(new Error(TOO_MANY));
        solve({ model: modelOf(job, cuts), seconds: 10, gap: 0 }, (reply) => {
          if (reply.type === "error") reject(new Error(reply.message));
          if (reply.type === "solved") resolve((list = { ...list, plan: planFrom(job, cuts, reply.solution) }));
        });
      }),
  };
}

/** CutOpt's own screen with its own style sheet, in a shadow root, so that neither changes the other. */
export function CutOptApp({ first, css }: { first: CutList; css: string }) {
  const [root, setRoot] = useState<ShadowRoot | null>(null);
  const [round, setRound] = useState(0);
  const [list, setList] = useState(first);
  // eslint-disable-next-line react-hooks/exhaustive-deps -- a reset starts with a fresh memory
  const api = useMemo(() => inThisPage(first) as Api, [first, round]);

  return (
    <Widget
      title="CutOpt, running in this page"
      about="These are the files Editor.tsx, Rows.tsx and PlanView.tsx from this chapter. Only the server is missing: here, your own browser works out the plan."
      onReset={() => {
        setList(first);
        setRound(round + 1);
      }}
      tries={[
        "Set the number of offcuts in stock to 0 and make the plan again. The braces need new bars now.",
        "Make the foot 12 1/2 inches long. Does the pattern of the six bars still work?",
        "Limit the new bars to 5 in stock, and read which pieces are missing.",
        "Type a length that is none, such as 81 1/3, and see what the screen says before anything is sent.",
      ]}
    >
      <div
        className="[color-scheme:light] dark:[color-scheme:dark] print:[color-scheme:light]"
        ref={(host) => {
          if (host && !root) setRoot(host.shadowRoot ?? host.attachShadow({ mode: "open" }));
        }}
      />
      {root &&
        createPortal(
          <>
            <style>{css}</style>
            <Editor key={round} api={api} list={list} onSaved={setList} />
          </>,
          root,
        )}
    </Widget>
  );
}

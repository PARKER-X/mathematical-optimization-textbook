"use client";

import React, { useState } from "react";
import { Terminal } from "lucide-react";
import { CodeOutput } from "./CodeOutput";
import { CopyButton } from "./CopyButton";
import { type RunInfo, RunPanel } from "./RunPanel";

const small = "rounded border border-[var(--border-color)] bg-surface px-2 py-0.5 font-mono text-[11px] font-medium text-ink transition-colors hover:bg-[#5eead4] hover:text-slate-950";

/** A listing that readers can change and run. Its colours come from the server as `children`. */
export function PythonCell({ file, code, output, children, ...run }: RunInfo & { file: string; code: string; output?: string; children: React.ReactNode }) {
  const [text, setText] = useState<string | null>(null);
  const current = text ?? code;
  const lines = current.split("\n");

  /** A new line starts under the one before it, since Python cares about the space in front. */
  const indent = (event: React.KeyboardEvent<HTMLTextAreaElement>) => {
    const { selectionStart, selectionEnd, value } = event.currentTarget;
    if (event.key !== "Enter" || event.nativeEvent.isComposing || event.shiftKey || event.ctrlKey || event.metaKey) return;
    const line = value.slice(value.lastIndexOf("\n", selectionStart - 1) + 1, selectionStart);
    const space = `${/^ */.exec(line)![0]}${/:\s*$/.test(line) ? "    " : ""}`;
    if (!space) return;
    event.preventDefault();
    const field = event.currentTarget;
    setText(`${value.slice(0, selectionStart)}\n${space}${value.slice(selectionEnd)}`);
    const caret = selectionStart + 1 + space.length;
    requestAnimationFrame(() => field.setSelectionRange(caret, caret));
  };

  return (
    <div className="not-prose brutal-card my-6 overflow-hidden">
      <div className="flex items-center justify-between gap-2 border-b-[1.5px] border-[var(--border-color)] bg-[var(--bg-subtle)] px-3.5 py-2 text-xs text-ink">
        <div className="flex min-w-0 items-center gap-2 font-mono font-semibold">
          <Terminal className="h-3.5 w-3.5 shrink-0" />
          <span className="truncate">{file}</span>
        </div>
        <div className="no-print flex shrink-0 items-center gap-1.5">
          <button type="button" onClick={() => setText(text === null ? code : null)} className={small}>
            {text === null ? "Edit" : text === code ? "Close" : "Undo changes"}
          </button>
          <CopyButton text={current} label="Copy" className="bg-surface text-[11px] font-medium transition-colors hover:bg-[#5eead4] hover:text-slate-950" />
        </div>
      </div>
      {text === null ? (
        children
      ) : (
        <textarea
          value={text}
          onChange={(event) => setText(event.target.value)}
          onKeyDown={indent}
          rows={lines.length + 1}
          wrap="off"
          spellCheck={false}
          autoCapitalize="off"
          autoCorrect="off"
          aria-label={`Code of ${file}`}
          className="block w-full resize-none overflow-x-auto bg-[var(--code-bg)] px-5 py-4 font-mono text-base leading-[1.6] text-ink sm:text-sm"
        />
      )}
      <CodeOutput output={output} />
      <RunPanel file={file} code={current} changed={current !== code} output={output} {...run} />
    </div>
  );
}

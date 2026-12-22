import React from "react";
import katex from "katex";
import { CopyButton } from "./CopyButton";

interface EquationBlockProps {
  id?: string;
  tex: string;
  number?: string;
  caption?: string;
}

/** Typeset while the site is built, so readers do not download KaTeX. */
export function EquationBlock({ id, tex, number, caption }: EquationBlockProps) {
  const html = katex.renderToString(tex, { displayMode: true, throwOnError: false, strict: false });

  return (
    <div id={id} className="math-block scroll-mt-20 brutal-card group relative my-6 px-4 py-3.5">
      <div className="flex items-center justify-between gap-3">
        <div
          className="min-w-0 flex-1 overflow-x-auto py-1 text-center"
          dangerouslySetInnerHTML={{ __html: html }}
        />
        {number && (
          <span className="shrink-0 pl-1 font-mono text-xs font-semibold text-muted select-none">
            ({number})
          </span>
        )}
      </div>

      <CopyButton
        text={tex}
        label="LaTeX"
        title="Copy LaTeX"
        className="absolute right-2 top-2 bg-paper text-[10px] font-semibold text-ink opacity-0 transition-opacity focus-visible:opacity-100 group-hover:opacity-100"
      />

      {caption && (
        <p className="mt-1.5 text-center font-mono text-[11px] text-muted">
          {caption}
        </p>
      )}
    </div>
  );
}

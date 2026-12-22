"use client";

import React, { useState } from "react";
import { ChevronDown, ChevronRight } from "lucide-react";

export function ExpandableSolution({ children }: { children: React.ReactNode }) {
  const [open, setOpen] = useState(false);

  return (
    <div className="mt-3.5 border-t border-hairline pt-3">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="no-print inline-flex items-center gap-1.5 font-mono text-xs font-bold text-ink hover:underline"
      >
        {open ? (
          <ChevronDown className="h-3.5 w-3.5" />
        ) : (
          <ChevronRight className="h-3.5 w-3.5" />
        )}
        <span>{open ? "Hide Solution" : "Show Solution"}</span>
      </button>
      <div
        className={`${
          open ? "block" : "hidden"
        } print-expand mt-3 space-y-2.5 rounded-md border border-hairline bg-[var(--bg-subtle)]/70 px-4 py-4 text-[0.93em] leading-[1.75] [&>p]:mb-2 [&>p:last-child]:mb-0 [&>ol]:my-2 [&>ol]:list-decimal [&>ol]:pl-5 [&>ol>li]:mb-1.5 [&>ul]:my-2 [&>ul]:list-disc [&>ul]:pl-5 [&>ul>li]:mb-1.5`}
      >
        {children}
      </div>
    </div>
  );
}

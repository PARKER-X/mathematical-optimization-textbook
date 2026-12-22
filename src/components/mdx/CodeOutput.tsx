/** What a listing printed when it was run, under its code. */
export function CodeOutput({ output }: { output?: string }) {
  if (!output) return null;
  return (
    <div className="border-t-[1.5px] border-[var(--border-color)] bg-[var(--bg-subtle)] px-3.5 py-2.5 text-ink">
      <div className="font-mono text-[11px] font-semibold text-muted">Output</div>
      <pre className="mt-1 overflow-x-auto font-mono text-xs leading-relaxed print:whitespace-pre-wrap">
        {output}
      </pre>
    </div>
  );
}

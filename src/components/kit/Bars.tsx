import React from "react";

export interface Bar {
  label: string;
  value: number;
  /** The value that fills the whole width */
  of: number;
  /** The value as the reader sees it, with its unit */
  shown: string;
}

/** Shares and loads: how much of something is used. */
export function Bars({ items }: { items: Bar[] }) {
  return (
    <dl className="space-y-2 text-xs text-ink print:break-inside-avoid">
      {items.map(({ label, value, of, shown }) => (
        <div key={label} className="grid grid-cols-[1fr_auto] gap-x-3 gap-y-1">
          <dt>{label}</dt>
          <dd className="font-mono font-semibold">{shown}</dd>
          <dd aria-hidden className="col-span-2">
            <svg className="block h-2 w-full" preserveAspectRatio="none" viewBox="0 0 100 1">
              <rect width={100} height={1} className="fill-hairline" />
              <rect width={(100 * value) / of} height={1} className="fill-[#257de0] dark:fill-[#338ced]" />
            </svg>
          </dd>
        </div>
      ))}
    </dl>
  );
}

import React from "react";
import clsx from "clsx";

export const button = "rounded border border-hairline bg-paper px-2 py-1 text-xs font-semibold text-ink hover:border-[var(--border-color)]";

interface SliderProps {
  label: React.ReactNode;
  value: number;
  /** The value as the reader sees it, with its unit */
  shown?: string;
  min: number;
  max: number;
  step?: number;
  onChange: (value: number) => void;
}

export function Slider({ label, value, shown = String(value), min, max, step = 1, onChange }: SliderProps) {
  return (
    <label className="block text-xs text-ink">
      <span className="flex items-baseline justify-between gap-3">
        <span>{label}</span>
        <span aria-hidden className="whitespace-nowrap font-mono font-semibold">{shown}</span>
      </span>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        aria-valuetext={shown}
        onChange={(event) => onChange(Number(event.target.value))}
        className="mt-1 block h-6 w-full accent-accent print:hidden"
      />
    </label>
  );
}

/** Pick one of a few. On paper only the picked one stays. */
export function Choice<Value extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: Value;
  options: Record<Value, string>;
  onChange: (value: Value) => void;
}) {
  return (
    <div role="group" aria-label={label} className="text-xs text-ink">
      <p className="mb-1">{label}</p>
      <div className="flex flex-wrap gap-1.5">
        {(Object.keys(options) as Value[]).map((option) => (
          <button
            key={option}
            type="button"
            aria-pressed={option === value}
            onClick={() => onChange(option)}
            className={clsx(
              "rounded border px-2 py-1 font-semibold",
              option === value ? "border-[var(--border-color)] bg-[#5eead4] text-slate-950" : "border-hairline bg-paper text-ink hover:border-[var(--border-color)] print:hidden"
            )}
          >
            {options[option]}
          </button>
        ))}
      </div>
    </div>
  );
}

export function Checkbox({ checked, onChange, children }: { checked: boolean; onChange: (checked: boolean) => void; children: React.ReactNode }) {
  return (
    <label className="flex cursor-pointer items-center gap-2 text-xs text-ink">
      <input type="checkbox" checked={checked} onChange={(event) => onChange(event.target.checked)} className="h-4 w-4 shrink-0 accent-accent" />
      <span>{children}</span>
    </label>
  );
}

/** Buttons that load a ready-made example. */
export function Presets<Item extends { label: string }>({ items, onPick }: { items: Item[]; onPick: (item: Item) => void }) {
  return (
    <div className="flex flex-wrap gap-1.5 print:hidden">
      {items.map((item) => (
        <button key={item.label} type="button" onClick={() => onPick(item)} className={button}>
          {item.label}
        </button>
      ))}
    </div>
  );
}

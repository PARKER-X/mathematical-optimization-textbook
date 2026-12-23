import { paste, type Row } from "./drafts.ts";

type Column = { key: string; label: string; hint?: string; number?: boolean };
type Props = { title: string; one: string; columns: Column[]; rows: Row[]; onChange: (rows: Row[]) => void };

/** A small spreadsheet: type into it, or paste cells copied from a real one. */
export function Rows({ title, one, columns, rows, onChange }: Props) {
  const keys = columns.map(({ key }) => key);
  const blank = Object.fromEntries(keys.map((key) => [key, ""]));
  const set = (at: number, key: string, text: string) => onChange(rows.map((row, i) => (i === at ? { ...row, [key]: text } : row)));

  return (
    <fieldset>
      <legend>{title}</legend>
      <table>
        <thead>
          <tr>
            {columns.map(({ key, label }) => <th key={key} scope="col">{label}</th>)}
            <th><span className="hidden">Remove</span></th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row, at) => (
            <tr key={at}>
              {columns.map(({ key, label, hint, number }) => (
                <td key={key} className={number ? "number" : undefined}>
                  <input
                    aria-label={`${label} of ${one} ${at + 1}`}
                    value={row[key]}
                    placeholder={hint}
                    onChange={(event) => set(at, key, event.target.value)}
                    onPaste={(event) => {
                      const pasted = key === keys[0] && paste(event.clipboardData.getData("text"), rows, at, keys);
                      if (!pasted) return;
                      event.preventDefault();
                      onChange(pasted);
                    }}
                  />
                </td>
              ))}
              <td>
                <button type="button" className="link" aria-label={`Remove ${one} ${at + 1}`} onClick={() => onChange(rows.filter((_, i) => i !== at))}>
                  ×
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <button type="button" className="link" onClick={() => onChange([...rows, blank])}>+ Add a {one}</button>
    </fieldset>
  );
}

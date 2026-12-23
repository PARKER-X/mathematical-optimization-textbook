import { useState } from "react";
import type { Api, CutList } from "./api.ts";
import { toDraft, toJob } from "./drafts.ts";
import { PlanView } from "./PlanView.tsx";
import { Rows } from "./Rows.tsx";

type Props = { api: Api; list: Partial<CutList> & Pick<CutList, "name" | "job" | "version">; onSaved: (list: CutList) => void };

export function Editor({ api, list, onSaved }: Props) {
  const [name, setName] = useState(list.name);
  const [draft, setDraft] = useState(() => toDraft(list.job));
  const [problem, setProblem] = useState("");
  const [busy, setBusy] = useState<"" | "saving" | "planning">("");

  const { unit } = draft;
  const job = toJob(draft);
  const changed = !list.id || name !== list.name || JSON.stringify(job) !== JSON.stringify(list.job);

  async function save(thenPlan: boolean) {
    if (typeof job === "string") return setProblem(job);
    setProblem("");
    try {
      let { id } = list;
      if (changed || !id) {
        setBusy("saving");
        const saved = await api.save({ id, name, job, version: list.version });
        id = saved.id;
        onSaved(saved);
      }
      if (thenPlan) {
        setBusy("planning");
        onSaved(await api.plan(id));
      }
    } catch (error) {
      setProblem((error as Error).message);
    } finally {
      setBusy("");
    }
  }

  return (
    <div className="editor">
      <form onSubmit={(event) => { event.preventDefault(); void save(true); }}>
        <label>
          Name of this list
          <input value={name} onChange={(event) => setName(event.target.value)} maxLength={100} required />
        </label>
        <div className="side-by-side">
          <label>
            Unit
            <select value={unit} onChange={(event) => setDraft({ ...draft, unit: event.target.value as typeof unit })}>
              <option value="in">inches</option>
              <option value="mm">millimeters</option>
            </select>
          </label>
          <label>
            Width of the saw cut
            <input value={draft.blade} onChange={(event) => setDraft({ ...draft, blade: event.target.value })} />
          </label>
        </div>
        <Rows
          title="Pieces you need"
          one="piece"
          rows={draft.pieces}
          onChange={(pieces) => setDraft({ ...draft, pieces })}
          columns={[
            { key: "name", label: "Name" },
            { key: "length", label: `Length, ${unit}`, number: true },
            { key: "quantity", label: "How many", number: true },
          ]}
        />
        <Rows
          title="Bars you can cut"
          one="bar"
          rows={draft.bars}
          onChange={(bars) => setDraft({ ...draft, bars })}
          columns={[
            { key: "name", label: "Name" },
            { key: "length", label: `Length, ${unit}`, number: true },
            { key: "price", label: "Price, USD", number: true },
            { key: "available", label: "In stock", hint: "no limit", number: true },
          ]}
        />
        {problem && <p role="alert" className="problem">{problem}</p>}
        <button className="main" disabled={busy !== ""}>{busy === "planning" ? "Working out the plan …" : "Make the plan"}</button>
        <button type="button" disabled={busy !== "" || !changed} onClick={() => void save(false)}>{busy === "saving" ? "Saving …" : "Save"}</button>
        {list.plan && !changed && <button type="button" onClick={() => window.print()}>Print</button>}
      </form>
      <div aria-live="polite">
        {list.plan && !changed && <PlanView job={list.job} plan={list.plan} />}
        {list.plan && changed && <p className="quiet">You changed the list. Make the plan again to see it.</p>}
      </div>
    </div>
  );
}

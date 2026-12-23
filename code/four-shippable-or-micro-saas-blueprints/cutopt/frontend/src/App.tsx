import { useCallback, useEffect, useState } from "react";
import { Refused, type Account, type Api, type CutList, type Line } from "./api.ts";
import { Editor } from "./Editor.tsx";
import { SIX_GATES } from "./example.ts";
import { SignIn } from "./SignIn.tsx";

const NEW = { name: "Six gates", job: SIX_GATES, version: 1 };

export function App({ api }: { api: Api }) {
  const [account, setAccount] = useState<Account | null | "asking">("asking");
  const [lines, setLines] = useState<Line[]>([]);
  // The key makes a fresh form for each list that is opened, and keeps the form when a list is saved
  const [open, setOpen] = useState<{ key: number; list: typeof NEW | CutList }>({ key: 0, list: NEW });
  const [problem, setProblem] = useState("");

  const refresh = useCallback(async () => {
    try {
      const [account, lines] = await Promise.all([api.me(), api.lists()]);
      setAccount(account);
      setLines(lines);
      setProblem("");
    } catch (error) {
      setAccount(null);
      if (!(error instanceof Refused && error.status === 401)) setProblem((error as Error).message);
    }
  }, [api]);

  useEffect(() => void refresh(), [refresh]);

  const show = (list: typeof NEW | CutList) => setOpen(({ key }) => ({ key: key + 1, list }));
  const run = (action: () => Promise<unknown>) => action().catch((error: Error) => setProblem(error.message));

  if (account === "asking") return <p className="quiet">One moment …</p>;
  if (!account) {
    return (
      <>
        {problem && <p role="alert" className="problem">{problem}</p>}
        <SignIn api={api} onEntered={() => void refresh()} />
      </>
    );
  }

  const openId = "id" in open.list ? open.list.id : undefined;
  return (
    <div className="app">
      <nav aria-label="Your cut lists">
        <h1>CutOpt</h1>
        <button onClick={() => show(NEW)}>New list</button>
        <ul>
          {lines.map(({ id, name }) => (
            <li key={id}>
              <button className="link" aria-current={id === openId || undefined} onClick={() => run(async () => show(await api.open(id)))}>{name}</button>
            </li>
          ))}
        </ul>
        {openId && (
          <button
            onClick={() =>
              window.confirm(`Delete “${open.list.name}”?`) &&
              run(async () => {
                await api.remove(openId);
                show(NEW);
                await refresh();
              })
            }
          >
            Delete this list
          </button>
        )}
        <p className="quiet">
          {account.email}
          <br />
          {account.plans_left === null ? "No limit on plans" : `${account.plans_left} free plans left`}
        </p>
        <button className="link" onClick={() => run(async () => { await api.leave(); show(NEW); setAccount(null); })}>Sign out</button>
      </nav>
      <main>
        {problem && <p role="alert" className="problem">{problem}</p>}
        <Editor
          key={open.key}
          api={api}
          list={open.list}
          onSaved={(list) => {
            setOpen(({ key }) => ({ key, list }));
            void refresh();
          }}
        />
      </main>
    </div>
  );
}

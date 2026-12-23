import { useState, type FormEvent } from "react";
import type { Api } from "./api.ts";

export function SignIn({ api, onEntered }: { api: Api; onEntered: () => void }) {
  const [how, setHow] = useState<"sign in" | "sign up">("sign in");
  const [problem, setProblem] = useState("");
  const [busy, setBusy] = useState(false);

  async function enter(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setBusy(true);
    setProblem("");
    try {
      await api.enter(how, String(form.get("email")), String(form.get("password")));
      onEntered();
    } catch (error) {
      setProblem((error as Error).message);
      setBusy(false);
    }
  }

  const isNew = how === "sign up";
  return (
    <form className="sign-in" onSubmit={enter}>
      <h1>CutOpt</h1>
      <p>Type in the pieces you need. Get the plan that uses the fewest bars.</p>
      <label>
        Email
        <input name="email" type="email" autoComplete="username" required />
      </label>
      <label>
        Password {isNew && <small>at least 10 characters</small>}
        <input name="password" type="password" minLength={10} autoComplete={isNew ? "new-password" : "current-password"} required />
      </label>
      {problem && <p role="alert" className="problem">{problem}</p>}
      <button className="main" disabled={busy}>{isNew ? "Create account" : "Sign in"}</button>
      <button type="button" className="link" onClick={() => setHow(isNew ? "sign in" : "sign up")}>
        {isNew ? "I have an account" : "I am new here"}
      </button>
    </form>
  );
}

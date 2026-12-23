// Not run: needs the service to be running. This is what the page in the customer's browser does.
type Job = { id: string; state: "waiting" | "running" | "done" | "failed"; answer: unknown; problem: string | null };

const pause = (seconds: number) => new Promise((resolve) => setTimeout(resolve, seconds * 1000));

/** Asks again when no reply comes, or when the service says it is away for a moment. */
async function ask(url: string, request: RequestInit, tries = 5): Promise<Job> {
  for (let left = tries; ; left--) {
    const reply = await fetch(url, request).catch(() => null);
    if (reply?.ok) return reply.json();
    if (reply && reply.status !== 503) throw new Error(`refused with status ${reply.status}`);
    if (left === 1) throw new Error("the service does not answer");
    await pause(2);
  }
}

export async function plan(server: string, apiKey: string, order: object, show: (job: Job) => void) {
  const headers = { "Content-Type": "application/json", "X-API-Key": apiKey };
  // One key for this click. Every repeat of the request carries it, so there is only ever one job.
  const once = { ...headers, "Idempotency-Key": crypto.randomUUID() };

  let job = await ask(`${server}/jobs`, { method: "POST", headers: once, body: JSON.stringify(order) });
  for (let wait = 1; job.state === "waiting" || job.state === "running"; wait = Math.min(2 * wait, 10)) {
    show(job);
    await pause(wait);
    job = await ask(`${server}/jobs/${job.id}`, { headers });
  }
  show(job);
  return job;
}

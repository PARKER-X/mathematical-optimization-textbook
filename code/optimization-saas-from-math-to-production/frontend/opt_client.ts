// Not run: needs the opt_saas API to be running.
export interface ProductionPayload {
  machining_hours: number;
  assembly_hours: number;
  profit_valve: number;
  profit_pump: number;
  integer_only: boolean;
}

export interface JobStatusResponse {
  job_id: string;
  status: "QUEUED" | "RUNNING" | "COMPLETED" | "FAILED";
  result: Record<string, unknown> | null;
}

export async function runOptimizationJob(
  apiBase: string,
  apiKey: string,
  payload: ProductionPayload,
  pollIntervalMs = 1000,
  maxPollAttempts = 60
): Promise<JobStatusResponse> {
  const submitRes = await fetch(`${apiBase}/v1/jobs`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-API-Key": apiKey,
      "Idempotency-Key": crypto.randomUUID(),
    },
    body: JSON.stringify(payload),
  });
  if (!submitRes.ok) {
    throw new Error(`Job submission failed (${submitRes.status})`);
  }
  const { job_id } = (await submitRes.json()) as JobStatusResponse;

  for (let attempt = 0; attempt < maxPollAttempts; attempt++) {
    const pollRes = await fetch(`${apiBase}/v1/jobs/${job_id}`, {
      headers: { "X-API-Key": apiKey },
    });
    if (!pollRes.ok) {
      throw new Error(`Polling failed (${pollRes.status})`);
    }
    const job = (await pollRes.json()) as JobStatusResponse;
    if (job.status === "COMPLETED" || job.status === "FAILED") {
      return job;
    }
    await new Promise((resolve) => setTimeout(resolve, pollIntervalMs));
  }
  throw new Error(`Polling timed out after ${maxPollAttempts} attempts for job ${job_id}`);
}

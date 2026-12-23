# Not run: needs Linux, Redis and an earlier version of the opt_saas project.
import asyncio
import json
import multiprocessing as mp
import resource
import time
from typing import Any, Dict

TIER_LIMITS = {
    "starter": {"queue": "queue:starter", "time_limit": 30, "ram_mb": 1024},
    "pro": {"queue": "queue:pro", "time_limit": 180, "ram_mb": 4096},
    "enterprise": {"queue": "queue:enterprise", "time_limit": 900, "ram_mb": 16384},
}

def _solver_child_entry(payload: dict, ram_mb: int, time_limit: int, event_q: mp.Queue) -> None:
    # Enforce hard virtual address-space & CPU limits inside child process only (Linux/Unix)
    ram_bytes = ram_mb * 1024 * 1024
    resource.setrlimit(resource.RLIMIT_AS, (ram_bytes, ram_bytes))
    resource.setrlimit(resource.RLIMIT_CPU, (time_limit + 5, time_limit + 5))

    from schemas import ProductionRequest
    from engine import execute_pipeline

    # Wrapper emits coarse stage frames around execute_pipeline; for live mid-solve B&B ticks,
    # push incumbent/bound updates directly to event_q from highspy or OR-Tools callbacks.
    event_q.put({"type": "progress", "incumbent": None, "best_bound": None, "gap_pct": None, "stage": "presolve"})
    req = ProductionRequest.model_validate(payload)
    result = execute_pipeline(req)
    if result.get("x") is not None:
        obj = result["objective"]
        gap = round(float(result.get("mip_gap", 0.0)) * 100.0, 2)
        event_q.put({"type": "progress", "incumbent": obj, "best_bound": obj, "gap_pct": gap, "stage": "optimal"})
    # Measure this specific child's peak RSS (KiB on Linux) so prior jobs never inflate peak_memory_mb
    peak_kb = resource.getrusage(resource.RUSAGE_SELF).ru_maxrss
    event_q.put({"type": "done", "result": result, "peak_memory_mb": round(peak_kb / 1024.0, 2)})

async def run_isolated_job(ctx: Dict[str, Any], job_id: str, org_id: str, tier: str, payload: dict) -> dict:
    redis = ctx["redis"]
    limits = TIER_LIMITS[tier]
    mp_ctx = mp.get_context("spawn")
    event_q = mp_ctx.Queue()
    proc = mp_ctx.Process(
        target=_solver_child_entry,
        args=(payload, limits["ram_mb"], limits["time_limit"], event_q),
        daemon=True,
    )
    t0 = time.monotonic()
    proc.start()

    final_result = None
    peak_mb = 0.0
    last_hb = 0.0
    try:
        while proc.is_alive() or not event_q.empty():
            now = time.monotonic()
            # 1. Refresh 15s heartbeat key every 5s
            if now - last_hb >= 5.0:
                await redis.set(f"job:{job_id}:heartbeat", "1", ex=15)
                last_hb = now

            # 2. Check cooperative cancellation flag
            if await redis.get(f"job:{job_id}:cancel"):
                proc.terminate()
                proc.join(timeout=2.0)
                if proc.is_alive():
                    proc.kill()
                await redis.publish(f"job:{job_id}:events", json.dumps({"type": "cancelled"}))
                return {"status": "CANCELLED", "error": "Cancelled by user"}

            # 3. Forward Branch-and-Bound incumbent/bound/gap frames to SSE Pub/Sub
            while not event_q.empty():
                msg = event_q.get_nowait()
                if msg["type"] == "done":
                    final_result = msg["result"]
                    peak_mb = float(msg.get("peak_memory_mb", 0.0))
                else:
                    await redis.publish(f"job:{job_id}:events", json.dumps(msg))

            # 4. Enforce hard wall-clock watchdog
            if now - t0 > limits["time_limit"] + 10:
                proc.kill()
                return {"status": "FAILED", "error": f"Exceeded {limits['time_limit']}s tier time limit"}
            await asyncio.sleep(0.25)

        proc.join()
        elapsed = round(time.monotonic() - t0, 4)
        if proc.exitcode != 0 or final_result is None:
            return {"status": "FAILED", "error": f"Solver subprocess exited with code {proc.exitcode}", "solve_seconds": elapsed, "peak_memory_mb": peak_mb}
        await redis.publish(f"job:{job_id}:events", json.dumps({"type": "completed", "result": final_result}))
        return {"status": "COMPLETED", "result": final_result, "solve_seconds": elapsed, "peak_memory_mb": peak_mb}
    finally:
        await redis.delete(f"job:{job_id}:heartbeat")
        # Clamp concurrency semaphore safely at zero
        await redis.eval(
            "local v = tonumber(redis.call('GET', KEYS[1]) or '0'); if v > 0 then return redis.call('DECR', KEYS[1]) end; return 0",
            1,
            f"sem:org:{org_id}",
        )

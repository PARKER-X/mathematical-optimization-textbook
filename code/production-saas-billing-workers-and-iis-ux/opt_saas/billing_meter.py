# Not run: needs PostgreSQL and a Stripe account.
import asyncio
import math
import uuid
import stripe

def compute_billable_units(solve_seconds: float, peak_memory_mb: float, num_vars: int) -> float:
    billable_sec = max(1, math.ceil(max(0.0, solve_seconds)))
    mem_factor = 1.0 + max(0.0, peak_memory_mb) / 1024.0
    var_factor = 1.0 + max(0, num_vars) / 50_000.0
    return round(billable_sec * mem_factor * var_factor, 4)

async def record_and_emit_usage(
    db_conn,
    org_id: str,
    job_id: str,
    stripe_customer_id: str,
    solve_seconds: float,
    peak_memory_mb: float,
    num_vars: int,
) -> int:
    raw_units = compute_billable_units(solve_seconds, peak_memory_mb, num_vars)
    billed_units = max(1, math.ceil(raw_units))
    # 1. Atomic idempotent ledger insert: UNIQUE(job_id) prevents duplicate billing
    inserted = await db_conn.fetchval(
        """
        INSERT INTO usage_events (id, org_id, job_id, solve_seconds, peak_memory_mb, num_vars, compute_units)
        VALUES ($1, $2, $3, $4, $5, $6, $7)
        ON CONFLICT (job_id) DO NOTHING
        RETURNING id
        """,
        str(uuid.uuid4()),
        org_id,
        job_id,
        solve_seconds,
        peak_memory_mb,
        num_vars,
        billed_units,
    )
    if inserted is None:
        return 0  # Already metered on an earlier worker attempt

    # 2. Emit Stripe Billing Meter event via threadpool (sync SDK) with matching integer units
    event = await asyncio.to_thread(
        stripe.billing.MeterEvent.create,
        event_name="opt_compute_units",
        identifier=f"job_{job_id}",
        payload={
            "stripe_customer_id": stripe_customer_id,
            "value": str(billed_units),
            "solve_seconds": f"{solve_seconds:.3f}",
            "peak_memory_mb": f"{peak_memory_mb:.1f}",
            "num_vars": str(num_vars),
        },
    )
    await db_conn.execute(
        "UPDATE usage_events SET stripe_meter_event_id = $1 WHERE id = $2",
        event.identifier,
        inserted,
    )
    return billed_units

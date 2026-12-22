# Not run: needs PostgreSQL and Redis.
import json
from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import StreamingResponse
from auth_rls import authenticate_tenant, get_db, get_redis

router = APIRouter(prefix="/v1/jobs", tags=["lifecycle"])

@router.post("/{job_id}/cancel", status_code=202)
async def cancel_job(
    job_id: str,
    tenant: dict = Depends(authenticate_tenant),
    redis=Depends(get_redis),
    db=Depends(get_db),
):
    row = await db.fetchrow("SELECT status FROM optimization_jobs WHERE id = $1", job_id)
    if not row:
        raise HTTPException(status_code=404, detail="Job not found")
    if row["status"] in ("COMPLETED", "FAILED", "CANCELLED"):
        raise HTTPException(status_code=409, detail=f"Job already {row['status']}")
    await redis.set(f"job:{job_id}:cancel", "1", ex=3600)
    return {"job_id": job_id, "cancel_requested": True}

@router.get("/{job_id}/events")
async def stream_job_events(
    job_id: str,
    tenant: dict = Depends(authenticate_tenant),
    redis=Depends(get_redis),
    db=Depends(get_db),
):
    # Subscribe before querying DB so no completion frame can slip between read and subscribe
    pubsub = redis.pubsub()
    await pubsub.subscribe(f"job:{job_id}:events")
    row = await db.fetchrow(
        "SELECT status, result_summary FROM optimization_jobs WHERE id = $1",
        job_id,
    )
    if not row:
        await pubsub.unsubscribe(f"job:{job_id}:events")
        raise HTTPException(status_code=404, detail="Job not found")

    async def event_generator():
        try:
            if row["status"] in ("COMPLETED", "FAILED", "CANCELLED"):
                ev_type = "cancelled" if row["status"] == "CANCELLED" else "completed"
                payload = json.dumps({"type": ev_type, "status": row["status"], "result": row["result_summary"]})
                yield f"data: {payload}\n\n"
                return
            async for message in pubsub.listen():
                if message["type"] != "message":
                    continue
                payload = message["data"].decode("utf-8") if isinstance(message["data"], bytes) else message["data"]
                yield f"data: {payload}\n\n"
                parsed = json.loads(payload)
                if parsed.get("type") in ("completed", "cancelled", "failed"):
                    break
        finally:
            await pubsub.unsubscribe(f"job:{job_id}:events")

    return StreamingResponse(event_generator(), media_type="text/event-stream")

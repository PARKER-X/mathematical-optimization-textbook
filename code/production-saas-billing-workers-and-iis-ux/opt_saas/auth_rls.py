# Not run: needs PostgreSQL and Redis.
import hashlib
import hmac
import os
from fastapi import HTTPException, Header, Depends

PEPPER = os.environ.get("API_KEY_PEPPER", "dev-pepper-change-me").encode("utf-8")

def hash_api_key(raw_key: str) -> str:
    return hmac.new(PEPPER, raw_key.encode("utf-8"), hashlib.sha256).hexdigest()

# Atomic Redis semaphore Lua script: returns 1 if slot acquired, 0 if limit reached
ACQUIRE_SEMAPHORE_LUA = """
local key = KEYS[1]
local limit = tonumber(ARGV[1])
local ttl = tonumber(ARGV[2])
local current = tonumber(redis.call("GET", key) or "0")
if current >= limit then
  return 0
end
local next_val = redis.call("INCR", key)
redis.call("EXPIRE", key, ttl)
return 1
"""

async def get_db():
    # Yield a request-scoped asyncpg connection from app.state.pg_pool inside a transaction
    raise NotImplementedError("Wire asyncpg pool dependency from FastAPI app.state")

async def get_redis():
    # Return the shared redis.asyncio client from app.state.redis
    raise NotImplementedError("Wire Redis client dependency from FastAPI app.state")

async def authenticate_tenant(
    db_conn=Depends(get_db),
    x_api_key: str | None = Header(default=None),
) -> dict:
    if not x_api_key or not x_api_key.strip():
        raise HTTPException(status_code=401, detail="Missing X-API-Key header")
    key_hash = hash_api_key(x_api_key.strip())
    row = await db_conn.fetchrow(
        "SELECT id, plan_tier, max_concurrent_jobs, stripe_customer_id "
        "FROM organizations WHERE api_key_hash = $1",
        key_hash,
    )
    if not row:
        raise HTTPException(status_code=401, detail="Invalid API key")
    # Pin Postgres RLS context to this transaction only
    await db_conn.execute("SELECT set_config('app.current_org_id', $1, true)", str(row["id"]))
    return dict(row)

async def acquire_concurrency_slot(redis, org_id: str, limit: int, ttl_sec: int = 1200) -> None:
    acquired = await redis.eval(
        ACQUIRE_SEMAPHORE_LUA,
        1,
        f"sem:org:{org_id}",
        limit,
        ttl_sec,
    )
    if int(acquired) == 0:
        raise HTTPException(
            status_code=429,
            detail=f"Concurrency limit reached ({limit} active jobs). Retry after a job finishes.",
            headers={"Retry-After": "5"},
        )

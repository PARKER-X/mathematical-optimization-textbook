-- Not run: needs a PostgreSQL server. This is claim() from jobs.py for several workers on several machines.
UPDATE jobs
SET state = 'running',
    attempt = attempt + 1,
    lease_until = now() + interval '30 seconds'
WHERE id = (
    SELECT id FROM jobs
    WHERE (state = 'waiting' OR (state = 'running' AND lease_until < now()))
      AND attempt < 3
    ORDER BY created, id
    LIMIT 1
    FOR UPDATE SKIP LOCKED
)
RETURNING id, attempt, order_json;

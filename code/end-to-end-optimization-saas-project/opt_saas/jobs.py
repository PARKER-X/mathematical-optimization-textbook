"""The job table: the only place where the service remembers anything."""
import json
import sqlite3
import time
import uuid

LEASE = 30  # seconds a worker may stay silent before its job is given to another
ATTEMPTS = 3  # attempts a job gets before it is given up


def clock(now):
    return time.time() if now is None else now


TABLE = """
CREATE TABLE IF NOT EXISTS jobs (
    id          TEXT PRIMARY KEY,
    customer    TEXT NOT NULL,
    request_key TEXT NOT NULL,
    order_json  TEXT NOT NULL,
    created     REAL NOT NULL,
    state       TEXT NOT NULL DEFAULT 'waiting' CHECK (state IN ('waiting', 'running', 'done', 'failed')),
    attempt     INTEGER NOT NULL DEFAULT 0,
    lease_until REAL,
    answer_json TEXT,
    problem     TEXT,
    UNIQUE (customer, request_key)
)
"""


class KeyReused(Exception):
    """The same request key came with a different order."""


class Jobs:
    def __init__(self, path):
        # With isolation_level=None every statement is a transaction of its own.
        self.db = sqlite3.connect(path, timeout=5, isolation_level=None, check_same_thread=False)
        self.db.row_factory = sqlite3.Row
        self.db.execute(TABLE)

    def rows(self, sql, *values):
        return self.db.execute(sql, values).fetchall()

    def changed(self, sql, *values):
        return self.db.execute(sql, values).rowcount == 1

    # For the web process

    def submit(self, customer, request_key, order, now=None):
        """Saves the order as a job, or finds the job that this request already made."""
        order_json = json.dumps(order, sort_keys=True)
        self.changed(
            """INSERT INTO jobs (id, customer, request_key, order_json, created) VALUES (?, ?, ?, ?, ?)
               ON CONFLICT (customer, request_key) DO NOTHING""",
            uuid.uuid4().hex, customer, request_key, order_json, clock(now),
        )
        [job] = self.rows("SELECT * FROM jobs WHERE customer = ? AND request_key = ?", customer, request_key)
        if job["order_json"] != order_json:
            raise KeyReused
        return job

    def read(self, customer, id):
        found = self.rows("SELECT * FROM jobs WHERE id = ? AND customer = ?", id, customer)
        return found[0] if found else None

    # For the workers

    def claim(self, now=None, lease=LEASE):
        """Takes the oldest job that is waiting, or whose worker has gone silent."""
        now = clock(now)
        self.db.execute(
            """UPDATE jobs SET state = 'failed', problem = 'every attempt went silent'
               WHERE state = 'running' AND lease_until < ? AND attempt >= ?""",
            (now, ATTEMPTS),
        )
        found = self.rows(
            """UPDATE jobs SET state = 'running', attempt = attempt + 1, lease_until = ?
               WHERE id = (SELECT id FROM jobs
                           WHERE (state = 'waiting' OR (state = 'running' AND lease_until < ?)) AND attempt < ?
                           ORDER BY created, id LIMIT 1)
               RETURNING id, attempt, order_json""",
            now + lease, now, ATTEMPTS,
        )
        return found[0] if found else None

    def renew(self, id, attempt, now=None, lease=LEASE):
        """Says "still working on it". False means that the job is no longer this worker's."""
        return self.changed(
            "UPDATE jobs SET lease_until = ? WHERE id = ? AND attempt = ? AND state = 'running'",
            clock(now) + lease, id, attempt,
        )

    def finish(self, id, attempt, answer):
        return self.changed(
            "UPDATE jobs SET state = 'done', answer_json = ? WHERE id = ? AND attempt = ? AND state = 'running'",
            json.dumps(answer), id, attempt,
        )

    def fail(self, id, attempt, problem, try_again):
        """Back to waiting if another attempt might end differently, otherwise failed for good."""
        state = "waiting" if try_again and attempt < ATTEMPTS else "failed"
        return self.changed(
            "UPDATE jobs SET state = ?, problem = ? WHERE id = ? AND attempt = ? AND state = 'running'",
            state, problem, id, attempt,
        )


if __name__ == "__main__":
    jobs = Jobs(":memory:")
    first = jobs.submit("apex", "monday-plan", {"any": "order"})
    again = jobs.submit("apex", "monday-plan", {"any": "order"})
    print("same request twice, same job:", first["id"] == again["id"])
    print("another customer sees it:", jobs.read("rival", first["id"]) is not None)

    slow = jobs.claim(now=1000)
    print("a second worker, at once:", jobs.claim(now=1001))
    fast = jobs.claim(now=1031)
    print("a second worker, 31 s later: attempt", fast["attempt"])
    print("the second worker finishes:", jobs.finish(first["id"], fast["attempt"], "plan B"))
    print("the first one wakes and finishes:", jobs.finish(first["id"], slow["attempt"], "plan A"))

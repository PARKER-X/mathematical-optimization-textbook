"""Which job is next? The customer with the fewest running jobs comes first."""
import sqlite3

NEXT = """
UPDATE jobs SET state = 'running'
WHERE id = (
    SELECT id FROM jobs AS mine
    JOIN (SELECT customer, SUM(state = 'running') AS busy FROM jobs GROUP BY customer) USING (customer)
    WHERE state = 'waiting' AND busy < :at_most
    ORDER BY busy, (SELECT MAX(id) FROM jobs WHERE customer = mine.customer AND state != 'waiting'), id
    LIMIT 1
)
RETURNING id, customer
"""


FIRST_COME = """
UPDATE jobs SET state = 'running'
WHERE id = (SELECT id FROM jobs WHERE state = 'waiting' ORDER BY id LIMIT 1) RETURNING id, customer
"""


def show(rule, at_most=99, workers=3):
    db = sqlite3.connect(":memory:", isolation_level=None)
    db.execute("CREATE TABLE jobs (id INTEGER PRIMARY KEY, customer TEXT, state TEXT DEFAULT 'waiting')")
    for customer in ["Apex"] * 8 + ["Bo"] * 2 + ["Cy"]:
        db.execute("INSERT INTO jobs (customer) VALUES (?)", (customer,))
    rounds = []
    while True:  # in each round, every worker does one job
        now = []
        while len(now) < workers and (job := db.execute(rule, {"at_most": at_most}).fetchone()):
            now.append(job[1])
        if not now:
            return " | ".join(" ".join(names) for names in rounds)
        rounds.append(now)
        db.execute("UPDATE jobs SET state = 'done' WHERE state = 'running'")


if __name__ == "__main__":
    print("first come:      ", show(FIRST_COME))
    print("by turns:        ", show(NEXT))
    print("at most 2 each:  ", show(NEXT, at_most=2))

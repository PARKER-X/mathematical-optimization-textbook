"""A line on the bill for each finished job, and never two."""
import sqlite3

TABLES = """
CREATE TABLE jobs (id TEXT PRIMARY KEY, customer TEXT, attempt INTEGER, state TEXT);
CREATE TABLE usage (
    job      TEXT PRIMARY KEY REFERENCES jobs,   -- one job, one line
    customer TEXT NOT NULL,
    month    TEXT NOT NULL,
    seconds  REAL NOT NULL,                      -- for us, to know our costs
    sent     INTEGER NOT NULL DEFAULT 0          -- told to the payment service
);
"""


def finish(db, id, attempt, month, seconds):
    """Saves the end of the job and its line on the bill together, or neither of them."""
    with db:
        ended = db.execute("""UPDATE jobs SET state = 'done'
                              WHERE id = ? AND attempt = ? AND state = 'running'""", (id, attempt))
        if ended.rowcount == 1:
            db.execute("""INSERT INTO usage (job, customer, month, seconds)
                          SELECT id, customer, ?, ? FROM jobs WHERE id = ?""", (month, seconds, id))
        return ended.rowcount == 1


def bill(db, customer, month, basic=49.00, included=100, extra=0.40):
    [plans] = db.execute("SELECT COUNT(*) FROM usage WHERE customer = ? AND month = ?",
                         (customer, month)).fetchone()
    return plans, basic + max(0, plans - included) * extra


def send(db, payment_service):
    """Can be repeated at any time. The name of the job makes a second message harmless."""
    for job, customer in db.execute("SELECT job, customer FROM usage WHERE sent = 0").fetchall():
        payment_service(name=job, customer=customer)
        with db:
            db.execute("UPDATE usage SET sent = 1 WHERE job = ?", (job,))


if __name__ == "__main__":
    db = sqlite3.connect(":memory:")
    db.executescript(TABLES)
    db.executemany("INSERT INTO jobs VALUES (?, 'apex', 2, 'running')", [(f"job {i}",) for i in range(130)])
    print("the worker of attempt 2 is done:    ", finish(db, "job 0", 2, "2027-01", 12.5))
    print("the same report comes once more:    ", finish(db, "job 0", 2, "2027-01", 12.5))
    print("the worker of attempt 1 wakes up:   ", finish(db, "job 0", 1, "2027-01", 99.0))
    for i in range(1, 130):
        finish(db, f"job {i}", 2, "2027-01", 3.0)
    print("plans and USD in January:           ", *bill(db, "apex", "2027-01"))

    received, broken = {}, []

    def payment_service(name, customer):
        received[name] = customer
        if len(received) == 50 and not broken:
            broken.append(True)
            raise ConnectionError  # the message arrived, but the reply did not

    try:
        send(db, payment_service)
    except ConnectionError:
        print("the connection broke. Try again.")
    send(db, payment_service)
    print("lines at the payment service:       ", len(received))

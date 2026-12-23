"""Tries every order in which two workers, their failures and the clock can meet over one job."""
from collections import deque

from jobs import Jobs

NOW, LEASE = 100, 2


class NoCheck(Jobs):
    """Takes any report about a job."""

    def changed(self, sql, *values):
        return super().changed(sql.replace("attempt = ? AND state = 'running'", "? > 0"), *values)


class StateOnly(Jobs):
    """Takes any report about a job that is running."""

    def changed(self, sql, *values):
        return super().changed(sql.replace("attempt = ? AND state", "? > 0 AND state"), *values)


class NoLease(Jobs):
    """Waits for a silent worker for ever."""

    def claim(self, now=None, lease=LEASE):
        return super().claim(now=0, lease=now + lease)  # at time 0 no lease has run out


def explore(kind):
    """A situation: the row, results recorded, whether an old attempt changed a newer one, what each worker holds."""
    jobs = kind(":memory:")
    id = jobs.submit("apex", "monday", {})["id"]

    def after(situation, event, who):
        state, attempt, lease_left, recorded, disturbed, *holds = situation
        if event == "time passes":
            return (state, attempt, max(lease_left - 1, -1), recorded, disturbed, *holds) if state == "running" else None
        mine = holds[who]
        if (event == "claims") != (mine == 0):
            return None
        jobs.db.execute(
            "UPDATE jobs SET state = ?, attempt = ?, lease_until = ?", (state, attempt, NOW + lease_left)
        )
        if event == "claims":
            job = jobs.claim(now=NOW, lease=LEASE)
            holds[who] = job["attempt"] if job else 0
        elif event == "renews":
            holds[who] = mine if jobs.renew(id, mine, now=NOW, lease=LEASE) else 0
        else:
            holds[who] = 0
            if event == "finishes":
                recorded += jobs.finish(id, mine, {})
            elif event == "reports a crash":
                jobs.fail(id, mine, "crash", try_again=True)
        [row] = jobs.rows("SELECT state, attempt, lease_until FROM jobs")
        left = row["lease_until"] - NOW if row["state"] == "running" else 0
        if event != "claims" and mine < attempt and state == "running":
            disturbed |= (row["state"], left) != (state, lease_left)
        return (row["state"], row["attempt"], left, recorded, disturbed, *holds)

    start = ("waiting", 0, 0, 0, False, 0, 0)
    story, leads_to, queue = {start: []}, {}, deque([start])
    while queue:
        situation = queue.popleft()
        leads_to[situation] = set()
        if situation[3] > 1:
            return "two results: " + ", ".join(story[situation])
        if situation[4] and kind is not NoCheck:
            return "an old attempt ends a newer one: " + ", ".join(story[situation])
        for event in ["claims", "renews", "finishes", "reports a crash", "dies", "time passes"]:
            for who in [0] if event == "time passes" else [0, 1]:
                next_one = after(situation, event, who)
                if next_one is None:
                    continue
                leads_to[situation].add(next_one)
                if next_one not in story:
                    name = event if event == "time passes" else f"{'AB'[who]} {event}"
                    story[next_one] = story[situation] + [name]
                    queue.append(next_one)

    can_end = {s for s in story if s[0] in ("done", "failed")}
    while grown := {s for s in story if s not in can_end and leads_to[s] & can_end}:
        can_end |= grown
    for situation in story:
        if situation not in can_end:
            return "no way to an end: " + ", ".join(story[situation])
    return f"{len(story)} situations, and none of the three troubles below"


if __name__ == "__main__":
    print("as built:          ", explore(Jobs))
    print("without any check: ", explore(NoCheck))
    print("only state checked:", explore(StateOnly))
    print("without a lease:   ", explore(NoLease))

"""Breaks every part of the service on purpose and checks what is left."""
import asyncio
import json
import sqlite3
import subprocess
import sys
import tempfile
import time
from pathlib import Path

from apex import APEX
from ask import ask
from in_the_request import big_order
from jobs import Jobs
from web import create_app
from worker import work_once


def fake_solver(code):
    return [sys.executable, "-c", code]


def the_reply_gets_lost(jobs, path):
    jobs.submit("apex", "monday", APEX)
    jobs.submit("apex", "monday", APEX)  # nothing came back, so the browser asks again
    return len(jobs.rows("SELECT id FROM jobs")) == 1


def the_worker_is_killed_while_solving(jobs, path):
    id = jobs.submit("apex", "monday", big_order(seconds=2))["id"]
    code = "import sys; from jobs import Jobs; from worker import work_once; work_once(Jobs(sys.argv[1]), lease=1)"
    worker = subprocess.Popen([*fake_solver(code), path], stderr=subprocess.DEVNULL)
    while jobs.read("apex", id)["state"] == "waiting":
        time.sleep(0.05)
    time.sleep(0.5)
    worker.kill()
    worker.wait()
    left_as = jobs.read("apex", id)["state"]
    time.sleep(1.1)
    work_once(jobs)
    job = jobs.read("apex", id)
    return left_as == "running" and (job["state"], job["attempt"]) == ("done", 2)


def the_worker_freezes_and_wakes_up_late(jobs, path):
    id = jobs.submit("apex", "monday", APEX)["id"]
    frozen = jobs.claim(lease=0.1)
    time.sleep(0.2)
    work_once(jobs)
    late = jobs.finish(id, frozen["attempt"], {"plan": "from the frozen worker"})
    return not late and "frozen" not in jobs.read("apex", id)["answer_json"]


def the_solver_crashes_every_time(jobs, path):
    bad = jobs.submit("apex", "monday", APEX, now=1)["id"]
    good = jobs.submit("apex", "tuesday", APEX, now=2)["id"]
    for _ in range(3):
        work_once(jobs, command=fake_solver("import os; os._exit(9)"))
    work_once(jobs)
    return jobs.read("apex", bad)["state"] == "failed" and jobs.read("apex", good)["state"] == "done"


def the_solver_never_stops(jobs, path):
    id = jobs.submit("apex", "monday", {**APEX, "seconds": 1})["id"]
    work_once(jobs, lease=1, command=fake_solver("import time; time.sleep(60)"), grace=0)
    job = jobs.read("apex", id)
    return job["state"] == "failed" and "time limit" in job["problem"]


def the_solver_returns_a_plan_that_cannot_be_made(jobs, path):
    id = jobs.submit("apex", "monday", APEX)["id"]
    wrong = json.dumps({"outcome": "best plan", "plan": {"valve": 60, "pump": 0}, "profit": 2400})
    work_once(jobs, command=fake_solver(f"print({wrong!r})"))
    return jobs.read("apex", id)["problem"] == "the plan failed its check: machining hours is 120, over the limit of 100"


def no_plan_can_keep_to_the_limits(jobs, path):
    pump = {**APEX["products"]["pump"], "at_least": 41}
    id = jobs.submit("apex", "monday", {**APEX, "products": {**APEX["products"], "pump": pump}})["id"]
    work_once(jobs)
    job = jobs.read("apex", id)
    return job["state"] == "done" and json.loads(job["answer_json"]) == {"outcome": "no plan exists"}


def the_database_goes_away_and_comes_back(jobs, path):
    app = create_app(path, {"secret": "apex"})

    def submit():
        return asyncio.run(ask(app, "POST", "/jobs", APEX, x_api_key="secret", idempotency_key="monday"))[0]

    outside = sqlite3.connect(path)
    outside.execute("ALTER TABLE jobs RENAME TO away")
    during = submit()
    outside.execute("ALTER TABLE away RENAME TO jobs")
    outside.close()
    return (during, submit()) == (503, 202)


if __name__ == "__main__":
    for story in [
        the_reply_gets_lost,
        the_worker_is_killed_while_solving,
        the_worker_freezes_and_wakes_up_late,
        the_solver_crashes_every_time,
        the_solver_never_stops,
        the_solver_returns_a_plan_that_cannot_be_made,
        no_plan_can_keep_to_the_limits,
        the_database_goes_away_and_comes_back,
    ]:
        with tempfile.TemporaryDirectory(ignore_cleanup_errors=True) as folder:
            path = str(Path(folder, "service.db"))
            print("held  " if story(Jobs(path), path) else "BROKEN", story.__name__.replace("_", " "))

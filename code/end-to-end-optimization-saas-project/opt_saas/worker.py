"""Takes jobs from the table and has them solved: python worker.py service.db"""
import json
import subprocess
import sys
import time
from pathlib import Path

from check import problems
from jobs import LEASE, Jobs

SOLVER = [sys.executable, str(Path(__file__).with_name("solve.py")), "-"]
GRACE = 10  # seconds a solver may run past its own time limit before it is killed


def solve_apart(order_json, still_ours, beat, command=SOLVER, grace=GRACE):
    """Runs the solver in a process of its own. Returns (answer, problem, try_again)."""
    deadline = time.monotonic() + json.loads(order_json).get("seconds", 30) + grace
    solver = subprocess.Popen(command, stdin=subprocess.PIPE, stdout=subprocess.PIPE, text=True)
    text = order_json
    try:
        while True:
            try:
                printed, _ = solver.communicate(text, timeout=beat)
                break
            except subprocess.TimeoutExpired:
                text = None  # it has been sent
            if time.monotonic() > deadline:
                return None, "the solver ran past its time limit and was stopped", False
            if not still_ours():
                return None, "another worker has this job now", False
    finally:
        solver.kill()
        solver.wait()
    if solver.returncode != 0:
        return None, f"the solver stopped with exit code {solver.returncode}", True
    return json.loads(printed), None, False


def work_once(jobs, lease=LEASE, **options):
    """Does one job from start to end. False if there was none."""
    job = jobs.claim(lease=lease)
    if job is None:
        return False
    id, attempt = job["id"], job["attempt"]
    answer, problem, try_again = solve_apart(
        job["order_json"], lambda: jobs.renew(id, attempt, lease=lease), beat=lease / 3, **options
    )
    if answer and "plan" in answer:
        broken = problems(json.loads(job["order_json"]), answer)
        if broken:
            answer, problem = None, "the plan failed its check: " + "; ".join(broken)
    if answer:
        jobs.finish(id, attempt, answer)
    else:
        jobs.fail(id, attempt, problem, try_again)
    return True


if __name__ == "__main__":
    if len(sys.argv) != 2:
        sys.exit(print("usage: python worker.py service.db"))
    jobs = Jobs(sys.argv[1])
    while True:
        if not work_once(jobs):
            time.sleep(1)

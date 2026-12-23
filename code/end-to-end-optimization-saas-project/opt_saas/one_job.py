"""One job from request to plan, through two copies of the web app and a worker in a process of its own."""
import asyncio
import subprocess
import sys
import tempfile
import time
from pathlib import Path

from apex import APEX
from ask import ask
from web import create_app


async def main(path):
    customers = {"apex-secret": "apex", "rival-secret": "rival"}
    first_copy, second_copy = create_app(path, customers), create_app(path, customers)

    status, job = await ask(first_copy, "POST", "/jobs", APEX, x_api_key="apex-secret", idempotency_key="monday-plan")
    print("first copy, submit:   ", status, job["state"])
    page = f"/jobs/{job['id']}"
    print("second copy, read:    ", *await state(second_copy, page))

    worker = subprocess.Popen([sys.executable, "worker.py", path])
    try:
        while (await state(second_copy, page))[1] in ("waiting", "running"):
            time.sleep(0.1)
        _, job = await ask(second_copy, "GET", page, x_api_key="apex-secret")
        print("second copy, read:    ", job["state"], "on attempt", job["attempt"])
        for key, value in job["answer"].items():
            print(f"    {key}: {value}")
        print("a rival asks for it:  ", *await ask(second_copy, "GET", page, x_api_key="rival-secret"))
    finally:
        worker.kill()
        worker.wait()


async def state(app, page):
    status, job = await ask(app, "GET", page, x_api_key="apex-secret")
    return status, job["state"]


if __name__ == "__main__":
    with tempfile.TemporaryDirectory(ignore_cleanup_errors=True) as folder:
        asyncio.run(main(str(Path(folder, "service.db"))))

"""What happens to a quick page while a plan is computed inside the web process."""
import asyncio
import random
import time

from fastapi import FastAPI

from ask import ask
from solve import solve


def big_order(products=150, machines=5, seconds=2):
    """The same model as the workshop, with one unit at most of each of many products."""
    draw = random.Random(1)
    hours = [{f"machine {m}": draw.randint(10, 59) for m in range(machines)} for _ in range(products)]
    return {
        "available_hours": {f"machine {m}": sum(h[f"machine {m}"] for h in hours) // 2 for m in range(machines)},
        "products": {
            f"product {i}": {"profit": sum(h.values()) // machines + draw.randint(0, 29), "hours": h, "at_most": 1}
            for i, h in enumerate(hours)
        },
        "whole_units": True,
        "seconds": seconds,
    }


app = FastAPI()


@app.post("/plan-async")
async def plan_async(order: dict):
    return solve(order)


@app.post("/plan-thread")
def plan_thread(order: dict):
    return solve(order)


@app.get("/health")
async def health():
    return "ok"


async def quick_page_during(path):
    start = time.perf_counter()
    plan = asyncio.create_task(ask(app, "POST", path, big_order()))
    await asyncio.sleep(0.05)
    await ask(app, "GET", "/health")
    quick = time.perf_counter() - start
    _, answer = await plan
    print(f"{path}: quick page after {quick:.0f} s, plan after {time.perf_counter() - start:.0f} s ({answer['outcome']})")


if __name__ == "__main__":
    asyncio.run(quick_page_during("/plan-async"))
    asyncio.run(quick_page_during("/plan-thread"))

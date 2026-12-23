"""Random orders of growing size: how much the optimizer saves, and how sure it is."""
import random

from optimization.by_hand import plan_by_hand
from optimization.job import Bar, Job, Piece
from optimization.planner import make_plan

INCH = 64
NEW, SHORT = Bar("20 feet", 240 * INCH, 6400), Bar("12 feet", 144 * INCH, 4100)


def random_order(kinds: int, bars: tuple[Bar, ...], seed: int) -> Job:
    r = random.Random(seed)
    lengths = [r.randint(12 * 4, 110 * 4) * INCH // 4 for _ in range(kinds)]
    return Job(tuple(Piece(f"piece {i}", length, r.randint(1, 20)) for i, length in enumerate(lengths)), bars, INCH // 8)


print("kinds  bars   saved against   proven to    at most above")
print("       to buy longest first   be the best  the lowest cost")
for kinds, bars in [(5, (NEW,)), (5, (NEW, SHORT)), (15, (NEW,)), (15, (NEW, SHORT)), (30, (NEW,))]:
    jobs = [random_order(kinds, bars, seed) for seed in range(5)]
    plans = [make_plan(job, seconds=4) for job in jobs]
    by_hand = sum(plan_by_hand(job).cost for job in jobs)
    cost, lowest = sum(plan.cost for plan in plans), sum(plan.lowest for plan in plans)
    best = sum(plan.best for plan in plans)
    print(f"{kinds:5}  {len(bars):6}  {1 - cost / by_hand:12.1%}  {best:4} of {len(plans)}  {cost / lowest - 1:14.2%}")

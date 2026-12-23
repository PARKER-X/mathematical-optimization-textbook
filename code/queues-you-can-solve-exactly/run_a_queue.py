"""The same queue without any formula: patients arrive, wait and leave, one event at a time."""

import heapq
import random
from statistics import mean, stdev

from queues import long_run


def average_wait(arrivals, service, servers, hours, chance):
    """Average minutes of waiting for the patients who arrive in this many hours."""
    free_at = [0.0] * servers  # when each nurse is free again, the earliest first
    now, waits = 0.0, []
    while True:
        now += chance.expovariate(arrivals)
        if now > hours:
            return 60 * mean(waits)
        start = max(now, free_at[0])
        waits.append(start - now)
        heapq.heapreplace(free_at, start + chance.expovariate(service))


chance = random.Random(2026)
for servers in (1, 2):
    runs = [average_wait(18, 20, servers, hours=1000, chance=chance) for _ in range(40)]
    margin = 2.02 * stdev(runs) / len(runs) ** 0.5  # 95% confidence, t distribution
    formula = long_run(18, 20, servers)["minutes of waiting"]
    print(f"{servers} at the desk: {mean(runs):.2f} ± {margin:.2f} minutes, formula {formula:.2f}")
    print(f"  shortest and longest average of a run: {min(runs):.2f} and {max(runs):.2f}")

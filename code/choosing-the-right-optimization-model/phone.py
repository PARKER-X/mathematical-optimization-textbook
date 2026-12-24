import heapq
from math import factorial

import numpy as np

CALLS, MINUTES = 60, 6  # calls per hour, minutes per call
load = CALLS * MINUTES / 60
print(f"work that arrives: {load:.0f} hours of talk per hour")


def formula(agents):
    """Average wait in minutes, if calls and talks are quite random."""
    queue = load**agents / factorial(agents) * agents / (agents - load)
    everyone = sum(load**k / factorial(k) for k in range(agents)) + queue
    return queue / everyone * MINUTES / (agents - load)


def play(agents, hours, seed=1):
    """The same by playing it through, call by call."""
    rng = np.random.default_rng(seed)
    count = CALLS * hours
    arrive = np.cumsum(rng.exponential(60 / CALLS, count))
    talk = rng.exponential(MINUTES, count)
    free, waited = [0.0] * agents, 0.0
    for a, t in zip(arrive, talk):
        start = max(a, heapq.heappop(free))
        waited += start - a
        heapq.heappush(free, start + t)
    return waited / count


for hours in (8, 80, 800):
    runs = [play(6, hours, seed) for seed in range(30)]
    print(f"6 agents, open for {hours:3} hours: average wait "
          f"{np.mean(runs):5.1f} minutes")
for agents in (7, 8, 9):
    print(f"{agents} agents: formula {formula(agents):.2f}, "
          f"played through {play(agents, 5000):.2f} minutes")

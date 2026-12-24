import numpy as np

from flexible import EARN, PRICE, plan

rng = np.random.default_rng(1)


def draw(n):
    return np.maximum(0, rng.normal([60, 60], [25, 25], (n, 2)))


def earned(machines, futures):
    """The profit in each future, without a solver."""
    own = np.minimum(futures, machines[:2])
    more = np.minimum(machines[2], (futures - own).sum(axis=1))
    return EARN * (own.sum(axis=1) + more) - PRICE @ machines


test = draw(200_000)
for n in (3, 10, 100):
    promised, kept = [], []
    for _ in range(20):
        machines, value = plan(draw(n), np.full(n, 1 / n))
        promised.append(value)
        kept.append(earned(machines, test).mean())
    print(f"{n} futures: promises {np.mean(promised):.0f}, "
          f"earns {np.mean(kept):.0f}")
simple = earned(np.array([60, 60, 0]), test).mean()
print(f"plan for the average: earns {simple:.0f}")
print("machines from the last 100:", machines.round())

import numpy as np

from warehouses import best_network

rng = np.random.default_rng(3)
sites, customers = rng.uniform(0, 100, (15, 2)), rng.uniform(0, 100, (60, 2))
room = rng.integers(700, 1300, 15)
data = {
    "lease": (room * rng.uniform(8, 14, 15)).round(-2),
    "room": room,
    "demand": rng.integers(20, 100, 60),
    "freight": (0.5 * np.abs(sites[:, None] - customers[None]).sum(axis=2)).round(1),
}
cost, rented, _, _ = best_network(data)
print(f"{2**15:,} choices of sites. Best: {rented.sum():.0f} sites for {cost:,.0f} USD")
for name, tight in [("one line for each site", False), ("and one for each pair", True)]:
    bound = best_network(data, whole=False, tight=tight)[0]
    print(f"  {name:23} bound {bound:,.0f} USD, {1 - bound / cost:.1%} too low")

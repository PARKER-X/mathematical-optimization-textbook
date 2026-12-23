import numpy as np

from orders import MONTH, best_orders

rng = np.random.default_rng(1)
sales = np.maximum(0, np.array(MONTH["demand"]) * (1 + 0.2 * rng.standard_normal((100_000, 4))))

print("reserve  cost of the plan  months with an empty shelf  bags missing")
for reserve in (0, 30, 60, 90):
    # Enough in stock at the start, so that only the reserve makes the difference
    cost, orders = best_orders(**{**MONTH, "start": 220, "reserve": reserve})
    stock, missing = np.full(len(sales), 220.0), np.zeros(len(sales))
    for t in range(4):
        stock += orders[t - 1] if t > 0 else 0
        missing += np.maximum(0, sales[:, t] - stock)
        stock = np.maximum(0, stock - sales[:, t])
    print(f"{reserve:7}  {cost:12,.0f} USD  {(missing > 0).mean():26.0%}  {missing.mean():12.1f}")

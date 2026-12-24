from itertools import product

import numpy as np
from scipy.optimize import minimize

# An hour with x megawatts costs b*x + a*x*x/2 USD
b, a = np.array([10, 14, 30]), np.array([0.1, 0.04, 0.02])
most = np.array([150, 200, 100])


def cost(x):
    return b @ x + a @ (x * x) / 2


def plan(demand):
    """Each plant is off, full, or between. Try all 27 cases."""
    for case in product(("off", "full", "between"), repeat=3):
        off, full, between = (np.array([c == k for c in case])
                              for k in ("off", "full", "between"))
        rest = demand - most[full].sum()
        if not between.any():
            continue  # no plant sets the price: a border case, left out
        # Between the limits, b + a*x = price for every plant
        price = ((rest + (b / a)[between].sum()) / (1 / a)[between].sum())
        x = np.where(between, (price - b) / a, most * full)
        push = price - b - a * x  # at a limit: what one more would save
        if ((x >= 0) & (x <= most)).all() and (push[full] >= 0).all() \
                and (push[off] <= 0).all():
            return x, price, push


for demand in (250, 300, 400):
    x, price, push = plan(demand)
    library = minimize(cost, [80] * 3, bounds=[(0, m) for m in most],
                       constraints={"type": "eq",
                                    "fun": lambda x: x.sum() - demand},
                       options={"ftol": 1e-10})
    print(f"demand {demand}: plants {x.round(1)}  cost {cost(x):.1f}  "
          f"library {library.fun:.1f}")
    print(f"  price {price:.2f}, one more megawatt costs "
          f"{cost(plan(demand + 1)[0]) - cost(x):.2f}, pushes "
          f"{(push.round(2) + 0.0).tolist()}")

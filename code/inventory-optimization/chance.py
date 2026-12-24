from math import sqrt

import numpy as np
from scipy.stats import norm

# Loaves of bread: sold for 3, made for 1, worthless tomorrow
chance = {8: 0.1, 9: 0.2, 10: 0.4, 11: 0.2, 12: 0.1}
for bake in chance:
    sold = sum(p * min(bake, wanted) for wanted, p in chance.items())
    print(f"bake {bake}: earn {3 * sold - bake:.1f}")

# Jackets: bought for 30, sold for 100, the rest goes for 10
z = norm.ppf(70 / 90)
print(f"jackets: {400 + 100 * z:.0f}")
for name, at in (("order 400", 0), ("best", z)):
    print(f"  {name}: {70 * 400 - 90 * 100 * norm.pdf(at):.0f} USD")

# When to order again: 50 a day, and the truck needs 4 days
z = norm.ppf(0.95)
for truck in (0, 1.5):
    spread = sqrt(4 * 12**2 + 50**2 * truck**2)
    lost = spread * (norm.pdf(z) - z * (1 - norm.cdf(z)))
    print(f"truck ±{truck}: spread {spread:.2f}, order at "
          f"{200 + z * spread:.0f}, short per round {lost:.2f}")


def rounds(at, n=200_000, seed=1):
    """The share of rounds that end without an empty shelf."""
    rng = np.random.default_rng(seed)
    # We look once a day, so part of a day is gone when we order
    below = rng.uniform(0, 1, n) * 50
    days = np.maximum(0, rng.normal(4, 1.5, n))
    sold = rng.normal(50 * days, 12 * np.sqrt(days))
    return np.mean(sold <= at), np.mean(sold <= at - below)


for at in (200, 330, 355):
    always, daily = rounds(at)
    print(f"order at {at}: {always:.0%} good rounds, "
          f"{daily:.0%} if we look once a day")

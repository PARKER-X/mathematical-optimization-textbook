from math import sqrt

SOLD, ORDER, HOLD = 12000, 150, 4  # units and USD per year


def cost(q, hold=HOLD):
    return ORDER * SOLD / q + hold * q / 2


def size(hold=HOLD):
    return sqrt(2 * ORDER * SOLD / hold)


best = size()
print(f"order {best:.1f} at a time, {cost(best):.2f} USD a year")
for factor in (0.5, 0.8, 1.2, 2):
    print(f"  {factor} times that: {cost(factor * best) / cost(best) - 1:+.1%}")

# Our own machine makes 36,000 a year while we sell
slower = HOLD * (1 - SOLD / 36000)
q = size(slower)
print(f"own machine: {q:.1f}, {cost(q, slower):.2f} USD")

# Customers may wait, for 12 USD per unit and year
wait = HOLD * 12 / (HOLD + 12)
q = size(wait)
print(f"customers wait: {q:.1f}, {cost(q, wait):.2f} USD")

# A lower price for the whole order from a certain size
for least, price in ((1, 20), (2000, 19.8), (3000, 19.8)):
    hold = 0.2 * price
    q = max(least, size(hold))
    total = price * SOLD + cost(q, hold)
    print(f"{price} USD from {least}: order {q:.0f}, {total:.0f} USD")

# Two products share 1,600 places: raise the rent until they fit
items = [(12000, 150, 4, 1), (8000, 100, 5, 1.5)]
low, high = 0, 100
for _ in range(60):
    rent = (low + high) / 2
    sizes = [sqrt(2 * k * d / (h + 2 * rent * w)) for d, k, h, w in items]
    full = sum(w * q for (*_, w), q in zip(items, sizes))
    low, high = (rent, high) if full > 1600 else (low, rent)
print(f"rent {rent:.3f}, sizes {[round(q, 1) for q in sizes]}")

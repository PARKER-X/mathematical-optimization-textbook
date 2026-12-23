from functools import lru_cache

DEMAND = [120, 180, 150, 200]
START, RESERVE = 160, 30
TRUCK, BAG, KEEP = 250, 12, 1.5
ORDERS = [0, *range(80, 401, 10)]


@lru_cache(maxsize=None)
def cheapest(week, stock, arriving):
    """Lowest cost from this week on, and the orders that give it. `arriving` was ordered a week ago."""
    if week == len(DEMAND):
        return 0, ()
    left = stock + arriving - DEMAND[week]
    if left < RESERVE:
        return float("inf"), ()
    options = []
    for order in ORDERS:
        later, orders = cheapest(week + 1, left, order)
        now = (TRUCK if order else 0) + BAG * order + KEEP * left
        options.append((now + later, (order, *orders)))
    return min(options)


cost, orders = cheapest(0, START, 0)
print(f"orders {orders}, {cost:,.0f} USD, {cheapest.cache_info().currsize} situations looked at")

from itertools import product

LOAD, PRICE, PEAK_PRICE = [4, 8, 12, 4], [40, 60, 120, 50], 100
SIZE, POWER, STEP = 4, 4, 0.5


def bill(levels):
    """Cost of a plan, given what is in the battery after each hour"""
    before = (0, *levels[:-1])
    moved = [now - old for old, now in zip(before, levels)]
    grid = [load + m for load, m in zip(LOAD, moved)]
    if max(map(abs, moved)) > POWER or min(grid) < 0:
        return None
    return sum(p * g for p, g in zip(PRICE, grid)) + PEAK_PRICE * max(grid)


steps = [STEP * k for k in range(int(SIZE / STEP) + 1)]
bills = {levels: cost for levels in product(steps, repeat=4) if (cost := bill(levels)) is not None}
best = min(bills, key=bills.get)
print(f"{len(bills):,} plans. Without the battery: {bills[0, 0, 0, 0]:,.0f} USD")
print(f"best: {bills[best]:,.0f} USD, in the battery after each hour: {best}")
print("just as good:", [levels for levels in bills if bills[levels] == bills[best] and levels != best])

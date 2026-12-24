"""From any feasible point of A x = b, x >= 0 to a corner that is as good."""

from fractions import Fraction


def dependency(columns):
    """Numbers w, not all zero, that add the columns up to zero, or None."""
    rows = [[Fraction(v) for v in row] for row in zip(*columns)]
    pivots = []  # the column that each finished row stands for
    for j in range(len(columns)):
        below = range(len(pivots), len(rows))
        found = next((i for i in below if rows[i][j] != 0), None)
        if found is None:  # column j is a combination of the pivot columns
            w = [Fraction(0)] * len(columns)
            w[j] = Fraction(1)
            for i, k in enumerate(pivots):
                w[k] = -rows[i][j]
            return w
        top = len(pivots)
        rows[top], rows[found] = rows[found], rows[top]
        rows[top] = [v / rows[top][j] for v in rows[top]]
        for i in range(len(rows)):
            if i != top:
                factor = rows[i][j]
                rows[i] = [v - factor * p for v, p in zip(rows[i], rows[top])]
        pivots.append(j)
    return None


def to_corner(c, A, x):
    x = [Fraction(v) for v in x]
    while True:
        positive = [j for j, v in enumerate(x) if v > 0]
        worth = 500 + sum(a * b for a, b in zip(c, x))
        plan = ", ".join(f"{names[j]} = {x[j]}" for j in positive)
        print(f"worth {worth}: {plan}")
        found = dependency([[row[j] for row in A] for j in positive])
        if found is None:
            return x
        w = [Fraction(0)] * len(x)
        for j, v in zip(positive, found):
            w[j] = v
        gain = sum(a * b for a, b in zip(c, w))
        if gain < 0 or (gain == 0 and min(w) >= 0):
            # The other way is better, or the first way never ends
            w = [-v for v in w]
        if min(w) >= 0:
            raise ValueError("the value can grow for ever")
        step = min(x[j] / -w[j] for j in positive if w[j] < 0)
        x = [v + step * d for v, d in zip(x, w)]


names = ["valves", "pumps over 10", "hours in", "hours out", "idle assembly"]
c = [40, 50, -8, 8, 0]  # and 500 USD for the ten pumps sold in any case
A = [[2, 1, -1, 1, 0], [1, 2, 0, 0, 1]]  # equal to 90 and 60

# 20 valves and 20 pumps: 60 machining hours, so 40 are rented out,
# and 20 assembly hours are idle
corner = to_corner(c, A, [20, 10, 0, 40, 20])
print("corner:", [str(v) for v in corner])

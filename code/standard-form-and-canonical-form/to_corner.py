"""From any feasible point of A x = b, x >= 0 to a corner that is worth at least as much."""

from fractions import Fraction


def dependency(columns):
    """Numbers w, not all zero, with which the columns add up to zero. None if there are none."""
    rows = [[Fraction(v) for v in row] for row in zip(*columns)]
    pivots = []  # the column that each finished row stands for
    for j in range(len(columns)):
        found = next((i for i in range(len(pivots), len(rows)) if rows[i][j] != 0), None)
        if found is None:  # column j is a combination of the pivot columns before it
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
                rows[i] = [v - rows[i][j] * p for v, p in zip(rows[i], rows[top])]
        pivots.append(j)
    return None


def to_corner(c, A, x):
    x = [Fraction(v) for v in x]
    while True:
        positive = [j for j, v in enumerate(x) if v > 0]
        print("  positive:", {names[j]: str(x[j]) for j in positive}, " worth", 500 + sum(a * b for a, b in zip(c, x)))
        found = dependency([[row[j] for row in A] for j in positive])
        if found is None:
            return x
        w = [Fraction(0)] * len(x)
        for j, v in zip(positive, found):
            w[j] = v
        gain = sum(a * b for a, b in zip(c, w))
        if gain < 0 or (gain == 0 and min(w) >= 0):
            w = [-v for v in w]  # the other way is better, or the first way never ends
        if min(w) >= 0:
            raise ValueError("the value can grow for ever")
        step = min(x[j] / -w[j] for j in positive if w[j] < 0)
        x = [v + step * d for v, d in zip(x, w)]


names = ["valves", "pumps over 10", "hours in", "hours out", "idle assembly"]
c = [40, 50, -8, 8, 0]  # and 500 USD for the ten pumps that are sold in any case
A = [[2, 1, -1, 1, 0], [1, 2, 0, 0, 1]]  # equal to 90 and 60

# 20 valves and 20 pumps: 60 machining hours, so 40 are rented out, and 20 assembly hours are idle
corner = to_corner(c, A, [20, 10, 0, 40, 20])
print("corner:", [str(v) for v in corner])

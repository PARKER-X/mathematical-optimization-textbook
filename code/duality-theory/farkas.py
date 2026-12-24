"""Remove one variable after another from A x <= b, and remember how each new limit was made.

The end is either a solution or multipliers that add up the limits to 0 <= a negative number.
"""

from fractions import Fraction


def farkas(A, b):
    m, n = len(A), len(A[0])
    # A limit is: its coefficients, its right-hand side, and the multipliers that made it from the first limits
    limits = [([Fraction(v) for v in A[i]], Fraction(b[i]), [Fraction(int(i == k)) for k in range(m)]) for i in range(m)]
    stages = []
    for j in reversed(range(n)):
        stages.append((j, limits))
        above = [scaled(limit, 1 / limit[0][j]) for limit in limits if limit[0][j] > 0]  # x_j <= ...
        below = [scaled(limit, -1 / limit[0][j]) for limit in limits if limit[0][j] < 0]  # x_j >= ...
        limits = [limit for limit in limits if limit[0][j] == 0] + [added(p, q) for p in above for q in below]

    # No variable is left, so each limit now says 0 <= its right-hand side
    for _, right, multipliers in limits:
        if right < 0:
            return "multipliers", multipliers

    x = [Fraction(0)] * n
    for j, limits in reversed(stages):  # the last variable removed is the first to get a value
        room = [(row[j], (right - sum(v * x[k] for k, v in enumerate(row) if k != j)) / row[j]) for row, right, _ in limits if row[j]]
        highest = min((value for factor, value in room if factor > 0), default=None)
        lowest = max((value for factor, value in room if factor < 0), default=None)
        x[j] = highest if highest is not None else lowest if lowest is not None else Fraction(0)
    return "solution", x


def scaled(limit, factor):
    row, right, multipliers = limit
    return [factor * v for v in row], factor * right, [factor * v for v in multipliers]


def added(p, q):
    return [u + v for u, v in zip(p[0], q[0])], p[1] + q[1], [u + v for u, v in zip(p[2], q[2])]


if __name__ == "__main__":
    def show(result):
        print(result[0], *result[1])

    # machining, assembly, at least 30 valves, at least so many pumps
    A = [[2, 1], [1, 2], [-1, 0], [0, -1]]
    show(farkas(A, [100, 80, -30, -25]))
    show(farkas(A, [100, 80, -30, -30]))

    # A plan and prices whose values agree: the workshop, solved without the simplex method
    #     x1   x2   y1   y2
    A = [[2, 1, 0, 0], [1, 2, 0, 0],  # the plan fits
         [0, 0, -2, -1], [0, 0, -1, -2],  # the prices are high enough
         [-40, -50, 100, 80],  # the bill is not above the profit
         [-1, 0, 0, 0], [0, -1, 0, 0], [0, 0, -1, 0], [0, 0, 0, -1]]
    show(farkas(A, [100, 80, -40, -50, 0, 0, 0, 0, 0]))

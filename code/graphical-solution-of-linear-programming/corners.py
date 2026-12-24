"""Solve a problem with two variables the way a person does on paper.

maximize c1*x1 + c2*x2 subject to a1*x1 + a2*x2 <= b for each limit, x >= 0
"""

from fractions import Fraction
from itertools import combinations


def with_axes(limits):
    """x1 >= 0 and x2 >= 0 are limits like all others."""
    return list(limits) + [(-1, 0, 0), (0, -1, 0)]


def crossing(one, two):
    """The point where two lines meet, or None if they are parallel."""
    (a, b, e), (c, d, f) = one, two
    det = a * d - b * c
    if det == 0:
        return None
    return Fraction(e * d - b * f, det), Fraction(a * f - e * c, det)


def corners(limits):
    """All crossings that respect every limit."""
    lines = with_axes(limits)
    points = {crossing(one, two) for one, two in combinations(lines, 2)}
    return sorted(
        p for p in points - {None}
        if all(a * p[0] + b * p[1] <= e for a, b, e in lines)
    )


def way_out(profit, limits):
    """A direction that stays allowed for ever and earns more, or None."""
    lines = with_axes(limits)
    along = [d for a, b, _ in lines for d in ((b, -a), (-b, a))]
    for d in along:
        stays = all(a * d[0] + b * d[1] <= 0 for a, b, _ in lines)
        if stays and profit[0] * d[0] + profit[1] * d[1] > 0:
            return d
    return None


def solve(profit, limits):
    points = corners(limits)
    if not points:
        return "infeasible", None, None
    if way_out(profit, limits):
        return "unbounded", None, None

    def value(p):
        return profit[0] * p[0] + profit[1] * p[1]

    best = max(points, key=value)
    return "optimal", best, value(best)


if __name__ == "__main__":
    apex = [(2, 1, 100), (1, 2, 80)]
    for x1, x2 in corners(apex):
        print(f"({x1}, {x2})".ljust(9), "earns", 40 * x1 + 50 * x2)
    print("open region:", solve((2, 3), [(-1, 1, 2), (1, -2, 2)])[0])
    print("no region:  ", solve((3, 2), [(1, 1, 4), (-2, -2, -12)])[0])

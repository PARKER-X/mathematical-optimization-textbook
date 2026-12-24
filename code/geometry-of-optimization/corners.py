from fractions import Fraction
from itertools import combinations

# Limits a1 x1 + a2 x2 + a3 x3 <= b, each as (a, b): a block with a cut
BLOCK = [((-1, 0, 0), 0), ((0, -1, 0), 0), ((0, 0, -1), 0),
         ((1, 0, 0), 4), ((0, 1, 0), 4), ((0, 0, 1), 4),
         ((1, 1, 1), 9)]


def dot(a, x):
    return sum(p * q for p, q in zip(a, x, strict=True))


def meet(limits):
    """The one point where these limits all hold with equality, or None."""
    rows = [[Fraction(v) for v in (*a, b)] for a, b in limits]
    n = len(rows)
    for j in range(n):
        i = next((i for i in range(j, n) if rows[i][j] != 0), None)
        if i is None:
            return None  # they do not fix a point
        rows[j], rows[i] = rows[i], rows[j]
        rows[j] = [v / rows[j][j] for v in rows[j]]
        for k in range(n):
            if k != j:
                f = rows[k][j]
                rows[k] = [v - f * p for v, p in zip(rows[k], rows[j])]
    return tuple(row[n] for row in rows)


def corners(limits):
    """All corners, each with the numbers of the limits it lies on."""
    n = len(limits[0][0])
    points = {meet(chosen) for chosen in combinations(limits, n)} - {None}
    return {x: [i for i, (a, b) in enumerate(limits) if dot(a, x) == b]
            for x in sorted(points) if all(dot(a, x) <= b for a, b in limits)}


if __name__ == "__main__":
    found = corners(BLOCK)
    print(len(found), "corners")
    for profit in [(3, 2, 1), (1, 1, 1), (-1, 2, 1)]:
        best = max(dot(profit, x) for x in found)
        where = [x for x in found if dot(profit, x) == best]
        print(profit, "best", best, "at",
              " ".join(str(tuple(map(int, x))) for x in where))

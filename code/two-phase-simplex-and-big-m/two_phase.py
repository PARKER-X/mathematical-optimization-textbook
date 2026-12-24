"""The two-phase simplex method, in exact fractions.

minimize c·x with A x = b and x >= 0, where b >= 0
"""

from fractions import Fraction


def pivot(rows, basis, r, j):
    """Column j becomes basic in row r. Row 0 is the objective."""
    rows[r] = [v / rows[r][j] for v in rows[r]]
    for i in range(len(rows)):
        if i != r and rows[i][j] != 0:
            rows[i] = [v - rows[i][j] * p for v, p in zip(rows[i], rows[r])]
    basis[r - 1] = j


def improve(rows, basis, columns):
    """Bland's rule on the given columns.

    Row 0 holds the reduced costs, and minus the value at its end.
    """
    while True:
        j = next((j for j in columns if rows[0][j] < 0), None)
        if j is None:
            return "optimal"
        ratios = [(row[-1] / row[j], basis[i], i + 1)
                  for i, row in enumerate(rows[1:]) if row[j] > 0]
        if not ratios:
            return "unbounded"
        pivot(rows, basis, min(ratios)[2], j)


def two_phase(c, A, b):
    m, n = len(A), len(c)
    # One artificial variable for each row. Together they are the first basis.
    rows = [[Fraction(0)] * n + [Fraction(1)] * m + [Fraction(0)]]
    for i in range(m):
        own = [Fraction(i == k) for k in range(m)]
        rows.append([Fraction(v) for v in A[i]] + own + [Fraction(b[i])])
    basis = [n + i for i in range(m)]
    # Write the sum of the artificial variables with the other variables
    for row in rows[1:]:
        rows[0] = [v - p for v, p in zip(rows[0], row)]

    # Phase one: make the sum as small as it can be
    improve(rows, basis, range(n))
    missing = -rows[0][-1]
    if missing > 0:
        proof = [1 - rows[0][n + i] for i in range(m)]
        return {"status": "infeasible", "missing": missing, "proof": proof}

    # An artificial variable may still be basic, at zero.
    # Swap it for a real one, or drop its row.
    dropped = []
    for r in range(m, 0, -1):
        if basis[r - 1] >= n:
            j = next((j for j in range(n) if rows[r][j] != 0), None)
            if j is None:
                dropped.append(r)
                del rows[r], basis[r - 1]
            else:
                pivot(rows, basis, r, j)
    first = [Fraction(0)] * n
    for row, j in zip(rows[1:], basis):
        first[j] = row[-1]

    # Phase two: the real costs, on the real columns
    rows = [row[:n] + row[-1:] for row in rows]
    rows[0] = [Fraction(v) for v in c] + [Fraction(0)]
    for row, j in zip(rows[1:], basis):
        rows[0] = [v - Fraction(c[j]) * p for v, p in zip(rows[0], row)]
    status = improve(rows, basis, range(n))
    if status == "unbounded":
        return {"status": status, "first": first}
    x = [Fraction(0)] * n
    for row, j in zip(rows[1:], basis):
        x[j] = row[-1]
    return {"status": status, "first": first, "x": x,
            "value": -rows[0][-1], "dropped": dropped}

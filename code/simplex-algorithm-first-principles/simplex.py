"""The simplex method with a tableau, in exact fractions.

Maximize c·x subject to A x <= b and x >= 0. Every b must be zero or more, so that
doing nothing is a corner to start from.
"""

from fractions import Fraction


def simplex(c, A, b):
    m, n = len(A), len(c)
    if min(b) < 0:
        raise ValueError("a negative right-hand side: x = 0 is not a corner to start from")

    # One row per constraint: its coefficients, one column per slack, the right-hand side
    rows = [
        [Fraction(v) for v in A[i]] + [Fraction(int(i == k)) for k in range(m)] + [Fraction(b[i])]
        for i in range(m)
    ]
    # The objective row holds the reduced costs, and minus the objective value at the end
    costs = [Fraction(v) for v in c] + [Fraction(0)] * (m + 1)
    basis = [n + i for i in range(m)]  # which variable each row gives the value of
    pivots, seen = [], set()

    def values(height):
        """A vector over all variables: `height(i)` for the basic variable of row i, else zero."""
        x = [Fraction(0)] * (n + m)
        for i, j in enumerate(basis):
            x[j] = height(i)
        return x

    while True:
        # Which variable improves the objective fastest per unit?
        enter = max(range(n + m), key=lambda j: costs[j])
        corner = values(lambda i: rows[i][-1])
        if costs[enter] <= 0:
            prices = [-v for v in costs[n : n + m]]
            return {"status": "optimal", "x": corner[:n], "value": -costs[-1], "prices": prices, "pivots": pivots}
        if frozenset(basis) in seen:
            raise RuntimeError("the same basis came back: use Bland's rule")
        seen.add(frozenset(basis))

        # Which basic variable reaches zero first?
        shrinking = [i for i in range(m) if rows[i][enter] > 0]
        if not shrinking:
            ray = values(lambda i: -rows[i][enter])
            ray[enter] = Fraction(1)
            return {"status": "unbounded", "x": corner[:n], "direction": ray[:n], "pivots": pivots}
        leave = min(shrinking, key=lambda i: (rows[i][-1] / rows[i][enter], basis[i]))
        pivots.append((enter, basis[leave]))

        # Solve the leaving row for the entering variable and substitute it everywhere else
        pivot = rows[leave][enter]
        rows[leave] = [v / pivot for v in rows[leave]]
        for row in rows[:leave] + rows[leave + 1 :] + [costs]:
            factor = row[enter]
            row[:] = [v - factor * p for v, p in zip(row, rows[leave])]
        basis[leave] = enter

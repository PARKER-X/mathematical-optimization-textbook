"""Brings a linear program into standard form, and brings answers back.

The problem: maximize c·x with rows (coefficients, relation, right-hand side),
where the relation is "<=", ">=" or "=". For each variable, `lowest` holds the
lowest value it may take, and None means that there is no lowest value.
"""

import numpy as np


def standard_form(c, rows, lowest):
    n, m = len(c), len(rows)
    columns, costs = [], []  # one entry per variable of the new problem
    # For each old variable: where it starts, and its columns with their factors
    meaning = []
    A_old = np.array([a for a, _, _ in rows], dtype=float)
    b = np.array([rhs for _, _, rhs in rows], dtype=float)
    constant = 0.0

    for j in range(n):
        start = 0.0 if lowest[j] is None else lowest[j]
        b -= A_old[:, j] * start
        constant += c[j] * start
        factors = [1, -1] if lowest[j] is None else [1]
        parts = [(len(columns) + k, factor) for k, factor in enumerate(factors)]
        meaning.append((start, parts))
        for factor in factors:
            columns.append(factor * A_old[:, j])
            costs.append(factor * c[j])

    for i, (_, relation, _) in enumerate(rows):
        if relation != "=":
            columns.append(np.eye(m)[i] * (1 if relation == "<=" else -1))
            costs.append(0.0)

    def back(x):
        return [
            float(start + sum(factor * x[k] for k, factor in parts))
            for start, parts in meaning
        ]

    return np.array(costs), np.column_stack(columns), b, constant, back


# Valves, pumps, and machining hours rented in (above zero) or out (below zero)
c = [40, 50, -8]
rows = [([2, 1, -1], "=", 100), ([1, 2, 0], "<=", 80)]
lowest = [0, 10, None]

if __name__ == "__main__":
    costs, A, b, constant, back = standard_form(c, rows, lowest)
    print("costs   ", costs + 0.0, " plus", constant)
    for row, right in zip(A, b):
        print("equation", row + 0.0, " =", right)
    print("the point (60, 0, 30, 0, 0) means", back([60, 0, 30, 0, 0]))

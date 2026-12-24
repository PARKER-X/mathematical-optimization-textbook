from fractions import Fraction as F
from math import floor

# max 3 x1 + 4 x2;  3 x1 + 5 x2 <= 21;  3 x1 + x2 <= 18
A, b, goal = [[3, 5], [3, 1]], [21, 18], [3, 4]
n = len(goal)

# Every column can be written with x1 and x2: slack = limit - row
slacks = [(row, limit) for row, limit in zip(A, b)]
table = [[*map(F, row), F(i == 0), F(i == 1), F(limit)]
         for i, (row, limit) in enumerate(slacks)]
cost = [*(F(-g) for g in goal), F(0), F(0), F(0)]
basis = [2, 3]


def pivot(i, j):
    table[i] = [v / table[i][j] for v in table[i]]
    others = [row for k, row in enumerate(table) if k != i]
    for row in [*others, cost]:
        factor = row[j]
        row[:] = [v - factor * p for v, p in zip(row, table[i])]
    basis[i] = j


while min(cost[:-1]) < 0:  # simplex method
    j = min(range(len(cost) - 1), key=lambda j: cost[j])
    rows = [i for i, row in enumerate(table) if row[j] > 0]
    pivot(min(rows, key=lambda i: table[i][-1] / table[i][j]), j)

while True:
    plan = {j: float(row[-1]) for j, row in zip(basis, table)}
    x1, x2 = plan.get(0, 0), plan.get(1, 0)
    print(f"bound {float(cost[-1]):6.3f} at {x1:.3f} {x2:.3f}", end="")
    broken = [i for i, row in enumerate(table) if row[-1].denominator > 1]
    if not broken:
        print("   whole, so it is the best plan")
        break
    # Gomory: the fractional parts of a row must add up to at least f
    row = table[max(broken, key=lambda i: table[i][-1] % 1)]
    part = [v % 1 for v in row]
    left, right = [F(0)] * n, -part[-1]
    for share, (coefficients, limit) in zip(part[n:-1], slacks):
        left = [a + share * c for a, c in zip(left, coefficients)]
        right += share * limit
    print(f"   cut: {left[0]} x1 + {left[1]} x2 <= {right}")
    # Add the cut as a row with its own slack, and repair with the dual simplex
    slacks.append((left, right))
    for old in [*table, cost]:
        old.insert(-1, F(0))
    table.append([*(-v for v in part[:-1]), F(1), -part[-1]])
    basis.append(len(cost) - 2)
    while min(r[-1] for r in table) < 0:
        i = min(range(len(table)), key=lambda i: table[i][-1])
        columns = [j for j in range(len(cost) - 1) if table[i][j] < 0]
        pivot(i, min(columns, key=lambda j: cost[j] / -table[i][j]))

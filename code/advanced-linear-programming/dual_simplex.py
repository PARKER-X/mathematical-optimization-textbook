from fractions import Fraction as F


def dual_simplex(rows, right, reduced, basic, names, value=0):
    """The dual simplex method for a maximization, on a tableau.

    The reduced costs must all be zero or below. The rows say:

    basic[i] + (sum of rows[i][j] * column j) = right[i].
    """
    rows = [[F(v) for v in row] for row in rows]
    right, reduced = [F(v) for v in right], [F(v) for v in reduced]
    basic, value = list(basic), F(value)
    while True:
        plan = [f"{names[j]} = {v}" for j, v in zip(basic, right)]
        print(f"  Z = {value}: " + ", ".join(plan))
        r = min(range(len(rows)), key=lambda i: right[i])
        if right[r] >= 0:
            return "optimal", value
        # Only a column with a negative entry can raise the variable of this row
        able = [j for j, v in enumerate(rows[r]) if v < 0]
        if not able:
            return "no plan", None
        q = min(able, key=lambda j: reduced[j] / rows[r][j])
        cost = reduced[q] / rows[r][q]
        print(f"    {names[basic[r]]} is too low; "
              f"{names[q]} repairs it at {cost} per unit")
        pivot = rows[r][q]
        rows[r], right[r] = [v / pivot for v in rows[r]], right[r] / pivot
        for i in range(len(rows)):
            if i != r and rows[i][q]:
                factor = rows[i][q]
                rows[i] = [v - factor * p for v, p in zip(rows[i], rows[r])]
                right[i] -= factor * right[r]
        value += reduced[q] * right[r]
        factor = reduced[q]
        reduced = [v - factor * p for v, p in zip(reduced, rows[r])]
        basic[r] = q


third = F(1, 3)
print("Apex, when only 10 casings are left:")
names = ["valves", "pumps", "idle machining", "idle assembly", "casings left"]
final = [
    [1, 0, 2 * third, -third, 0],
    [0, 1, -third, 2 * third, 0],
    [0, 0, third, -2 * third, 1],
]
right, reduced = [40, 20, 10 - 20], [0, 0, -10, -20, 0]
print(" ", *dual_simplex(final, right, reduced, [0, 1, 4], names, 2600))

print("The clinic, starting with nobody (maximize minus the cost):")
names = ["own", "agency", "too many", "at home"]
rows, costs = [[-1, -1, 1, 0], [1, 0, 0, 1]], [-200, -300, 0, 0]
print(" ", *dual_simplex(rows, [-6, 4], costs, [2, 3], names))

print("The staff room with 4 beds:")
rows = [[-1, -1, 1, 0], [1, 1, 0, 1]]
print(" ", *dual_simplex(rows, [-6, 4], costs, [2, 3], names))

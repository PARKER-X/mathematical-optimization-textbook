from fractions import Fraction


def dot(a, b):
    return sum(p * q for p, q in zip(a, b, strict=True))


def times(A, B):
    """Matrix product: every row of A with every column of B."""
    return [[dot(row, column) for column in zip(*B)] for row in A]


def reduce(rows):
    """Eliminate. Returns the reduced rows and the pivot columns."""
    rows = [[Fraction(v) for v in row] for row in rows]
    pivots = []
    for j in range(len(rows[0])):
        r = len(pivots)
        i = next((i for i in range(r, len(rows)) if rows[i][j] != 0), None)
        if i is None:
            continue  # nothing left in this column
        rows[r], rows[i] = rows[i], rows[r]
        rows[r] = [v / rows[r][j] for v in rows[r]]
        for k in range(len(rows)):
            if k != r:
                factor = rows[k][j]
                rows[k] = [v - factor * p for v, p in zip(rows[k], rows[r])]
        pivots.append(j)
    return rows, pivots


def solve(A, b):
    """Say what the solutions of Ax = b look like."""
    n = len(A[0])
    rows, pivots = reduce([row + [value] for row, value in zip(A, b)])
    if n in pivots:
        return "no solution"
    if len(pivots) < n:
        return f"infinitely many, with {n - len(pivots)} free"
    return "only x = (" + ", ".join(str(row[n]) for row in rows[:n]) + ")"


if __name__ == "__main__":
    print(times([[1, 2], [0, 3]], [[2, -1], [4, 1]]))
    print(times([[2, -1], [4, 1]], [[1, 2], [0, 3]]))
    print(solve([[2, 1], [1, 2]], [10, 8]))
    print(solve([[1, 2], [2, 4]], [10, 20]))
    print(solve([[1, 2], [2, 4]], [10, 25]))
    print(solve([[1, 1, -1]], [0]))

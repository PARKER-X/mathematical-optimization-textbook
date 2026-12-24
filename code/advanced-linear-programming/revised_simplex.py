import numpy as np
from scipy.linalg import lu_factor, lu_solve
from scipy.sparse import csc_array


class Basis:
    """B as an LU factorization of an old basis and the swaps since then."""

    def __init__(self, A, basic):
        self.A, self.basic = A, list(basic)
        self.refactor()

    def refactor(self):
        self.lu, self.swaps = lu_factor(self.A[:, self.basic].toarray()), []

    def solve(self, right):
        """x with B x = right: first the old basis, then swap after swap."""
        x = lu_solve(self.lu, right)
        for row, d in self.swaps:
            x[row] /= d[row]
            x -= np.where(np.arange(len(x)) == row, 0.0, d * x[row])
        return x

    def solve_transposed(self, right):
        """y with B' y = right: the same steps, turned around."""
        y = np.array(right, float)
        for row, d in reversed(self.swaps):
            y[row] = (y[row] - (d @ y - d[row] * y[row])) / d[row]
        return lu_solve(self.lu, y, trans=1)

    def swap(self, row, entering, d):
        self.basic[row] = entering
        self.swaps.append((row, d))
        if len(self.swaps) == 50:
            self.refactor()


def largest(reduced, basic, full):
    """Dantzig's rule: the column with the largest reduced cost."""
    return int(reduced.argmax())


def revised_simplex(c, A, b, rule=largest, report=None):
    """maximize c x with A x <= b, x >= 0 and b >= 0.

    Returns the plan, the prices and the number of steps.
    """
    m, n = A.shape
    full = csc_array(np.hstack([A, np.eye(m)]))
    cost = np.concatenate([c, np.zeros(m)])
    B, x = Basis(full, range(n, n + m)), np.array(b, float)
    for step in range(10_000):
        y = B.solve_transposed(cost[B.basic])        # 1. the prices
        reduced = cost - full.T @ y                  # 2. the reduced costs
        reduced[B.basic] = 0
        entering = rule(reduced, B.basic, full)
        if report:
            report(step, B.basic, x, y, reduced)
        if reduced[entering] <= 1e-9:
            plan = np.zeros(n + m)
            plan[B.basic] = x
            return plan[:n], y, step
        # 3. how the basic variables react
        d = B.solve(full[:, [entering]].toarray().ravel())
        ratios = np.full(m, np.inf)
        np.divide(x, d, out=ratios, where=d > 1e-9)  # 4. the ratio test
        row = int(ratios.argmin())
        if ratios[row] == np.inf:
            raise ValueError("unbounded")
        length = ratios[row]
        x = x - length * d
        x[row] = length
        B.swap(row, entering, d)                     # 5. the new basis
    raise RuntimeError("too many steps")


if __name__ == "__main__":
    names = ["valves", "pumps", "idle machining", "idle assembly"]

    def show(step, basic, x, y, reduced):
        pairs = zip(basic, x)
        print(f"step {step}:",
              ", ".join(f"{names[j]} {value:g}" for j, value in pairs))
        print(f"  prices {y.round(4) + 0.0}, "
              f"reduced costs {reduced.round(4) + 0.0}")

    A = np.array([[2.0, 1.0], [1.0, 2.0]])
    c, b = np.array([40.0, 50.0]), np.array([100.0, 80.0])
    revised_simplex(c, A, b, report=show)

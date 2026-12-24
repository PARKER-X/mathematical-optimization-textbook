from itertools import product

from scipy.optimize import linprog

# maximize x1 + 2 x2
ROWS = [([2, 2], 7), ([-1, 2], 2)]
dots = [(a, b) for a, b in product(range(8), repeat=2)
        if all(c[0] * a + c[1] * b <= rhs for c, rhs in ROWS)]
best = max(a + 2 * b for a, b in dots)
print(len(dots), "whole plans, the best is worth", best)


def report(name, rows):
    lost = [d for d in dots
            if any(c[0] * d[0] + c[1] * d[1] > rhs for c, rhs in rows)]
    found = linprog([-1, -2], A_ub=[c for c, _ in rows],
                    b_ub=[rhs for _, rhs in rows])
    a, b = found.x
    print(f"{name:20} corner ({a:.2f}, {b:.2f})  bound {-found.fun:.2f}",
          f" lost plans: {lost if lost else 'none'}")


report("as written", ROWS)
report("+ x2 <= 1", ROWS + [([0, 1], 1)])
report("+ x1 + x2 <= 3", ROWS + [([0, 1], 1), ([1, 1], 3)])
report("+ x1 <= 2, wrong!", ROWS + [([0, 1], 1), ([1, 0], 2)])

from scipy.optimize import linprog

BUILD, MAKE, BUY = 2, 1, 6
futures = [3, 5, 9]  # equally likely


def later(x):
    """The average cost after building x, and what one more would save."""
    cost = [MAKE * min(x, d) + BUY * max(0, d - x) for d in futures]
    slope = [MAKE - BUY if d > x else 0 for d in futures]
    return sum(cost) / 3, sum(slope) / 3


cuts, best = [], float("inf")
while True:
    # Master: x and t, where t must lie above all cuts so far
    A = [[slope, -1] for slope, _ in cuts] or None
    b = [-start for _, start in cuts] or None
    master = linprog([BUILD, 1], A, b, bounds=[(0, 10), (0, None)])
    x = master.x[0]
    cost, slope = later(x)
    best = min(best, BUILD * x + cost)
    print(f"build {x:.2f}: at least {master.fun:.2f}, at most {best:.2f}")
    if best - master.fun < 1e-6:
        break
    cuts.append((slope, cost - slope * x))
    print(f"  new cut: t >= {cost - slope * x:.2f} - {-slope:.2f} x")

import numpy as np

# Two products with their slacks:
# valves, pumps, idle machining hours, idle assembly hours
names = ["valves", "pumps", "idle machining", "idle assembly"]
c = np.array([40, 50, 0, 0])
A = np.array([[2, 1, 1, 0], [1, 2, 0, 1]])
b = np.array([100, 80])


def step(basis):
    """What one step of the simplex method needs, from the basis alone."""
    B = A[:, basis]
    x_B = np.linalg.solve(B, b)
    prices = np.linalg.solve(B.T, c[basis])
    reduced = c - prices @ A
    values = [f"{names[j]} = {v:g}" for j, v in zip(basis, x_B)]
    print("basis:", ", ".join(values))
    print("  hours are worth", prices, " profit", c[basis] @ x_B)
    print("  reduced costs", reduced)
    enter = int(np.argmax(reduced))
    if reduced[enter] <= 1e-9:
        print("  nothing improves: optimal")
        return None
    d = np.linalg.solve(B, A[:, enter])
    ratios = [x / v if v > 1e-9 else np.inf for x, v in zip(x_B, d)]
    leave = int(np.argmin(ratios))
    print(f"  {names[enter]} enters, d = {d}, step {ratios[leave]:g}, "
          f"{names[basis[leave]]} leaves")
    return [enter if i == leave else j for i, j in enumerate(basis)]


basis = [2, 3]
while basis:
    basis = step(basis)

import cvxpy as cp
import numpy as np


def show(name, problem, *answers):
    assert problem.is_dcp()
    problem.solve()
    values = "  ".join(str(np.round(a.value, 3)) for a in answers)
    print(f"{name:18} {problem.status}, value {problem.value:8.4f}  {values}")


# QP: three assets, least risk for a return of at least 6
risk = np.array([[4, 1, 0], [1, 9, 2], [0, 2, 16]])
w = cp.Variable(3, nonneg=True)
show("QP, least risk", cp.Problem(cp.Minimize(cp.quad_form(w, risk)),
     [cp.sum(w) == 1, np.array([4, 7, 9]) @ w >= 6]), w)

# SOCP: a limit that must hold for all coefficients at most `spread` away
x = cp.Variable(2, nonneg=True)
usual, limit = np.array([2, 1]), 10
for spread in (0, 0.5):
    goal = cp.Maximize(3 * x[0] + 2 * x[1])
    show(f"SOCP, spread {spread}", cp.Problem(goal, [
        usual @ x + spread * cp.norm(x) <= limit, x[0] + 3 * x[1] <= 15]), x)

# Geometric program: convex only after taking logarithms
wide, high = cp.Variable(pos=True), cp.Variable(pos=True)
fence = cp.Problem(cp.Minimize(2 * wide + 8 * high), [wide * high >= 4])
print("fence as it stands: accepted?", fence.is_dcp(),
      " with logarithms?", fence.is_dgp())
fence.solve(gp=True)
print(f"fence: value {fence.value:.4f}, {wide.value:.3f} by {high.value:.3f}")

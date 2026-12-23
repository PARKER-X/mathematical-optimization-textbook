import cvxpy as cp
import highspy
import numpy as np

A, B, BUDGET = np.array([120, 90, 150]), np.array([0.02, 0.05, 0.01]), 200

spend = cp.Variable(3, nonneg=True)
limit = cp.sum(spend) <= BUDGET
problem = cp.Problem(cp.Maximize(A @ cp.log(1 + cp.multiply(B, spend))), [limit])
problem.solve(solver=cp.CLARABEL)
print(f"with the curve: {problem.value:.2f} orders, {np.round(spend.value, 1)}, price {limit.dual_value:.3f}")

for lines in (3, 6, 12, 50):
    h = highspy.Highs()
    h.silent()
    x = [h.addVariable() for _ in range(3)]
    y = [h.addVariable() for _ in range(3)]
    h.addConstr(sum(x) <= BUDGET)
    for i in range(3):
        for at in np.linspace(0, BUDGET, lines):
            # The straight line that touches the curve at this amount lies above it everywhere else
            height, slope = A[i] * np.log(1 + B[i] * at), A[i] * B[i] / (1 + B[i] * at)
            h.addConstr(y[i] <= float(height - slope * at) + float(slope) * x[i])
    h.maximize(sum(y))
    mix = np.array([h.val(v) for v in x])
    true = A @ np.log(1 + B * mix)
    print(f"{lines:2} straight lines for each: promises {h.getInfo().objective_function_value:.2f}, brings {true:.2f}, {np.round(mix, 1)}")

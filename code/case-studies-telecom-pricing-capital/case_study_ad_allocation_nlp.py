import cvxpy as cp
import numpy as np

alpha = np.array([120.0, 90.0, 150.0])
beta = np.array([0.02, 0.05, 0.01])
budget = 200.0

x = cp.Variable(3, nonneg=True)
conversions = cp.sum(cp.multiply(alpha, cp.log(1 + cp.multiply(beta, x))))
budget_constraint = cp.sum(x) <= budget

prob = cp.Problem(cp.Maximize(conversions), [budget_constraint])
prob.solve()
if prob.status not in (cp.OPTIMAL, cp.OPTIMAL_INACCURATE) or x.value is None:
    raise RuntimeError(f"Optimization failed: {prob.status}")

print("Optimal Spend ($k):", np.round(x.value, 2))
print("Expected Conversions:", round(prob.value, 2))
print("Budget Shadow Price mu*:", round(float(budget_constraint.dual_value), 4))

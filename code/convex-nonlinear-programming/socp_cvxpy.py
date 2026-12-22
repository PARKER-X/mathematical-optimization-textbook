import cvxpy as cp
import numpy as np

x = cp.Variable(2)
# Minimize -3*x1 - 4*x2 subject to Euclidean norm ball ||x||_2 <= 5 (SOCP)
prob = cp.Problem(cp.Minimize(-3 * x[0] - 4 * x[1]), [cp.norm(x, 2) <= 5])
prob.solve()
print("SOCP optimum:", np.round(x.value, 4), "Value:", round(prob.value, 4))

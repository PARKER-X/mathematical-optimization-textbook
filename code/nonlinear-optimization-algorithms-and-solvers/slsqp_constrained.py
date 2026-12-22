from scipy.optimize import minimize

# Minimize (x1 - 3)^2 + (x2 - 2)^2 subject to x1 + x2 <= 3
obj = lambda x: (x[0] - 3)**2 + (x[1] - 2)**2
cons = [{"type": "ineq", "fun": lambda x: 3.0 - x[0] - x[1]}]  # SciPy ineq means >= 0
res = minimize(obj, x0=[0.0, 0.0], method="SLSQP", constraints=cons)
print("Success:", res.success, "| x*:", res.x.round(4), "| f*:", round(res.fun, 4))

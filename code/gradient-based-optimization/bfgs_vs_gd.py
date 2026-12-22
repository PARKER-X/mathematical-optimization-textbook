from scipy.optimize import minimize

def rosenbrock(v):
    x, y = v
    return (1 - x) ** 2 + 100 * (y - x**2) ** 2

res = minimize(rosenbrock, x0=[-1.2, 1.0], method="BFGS")
print("BFGS nit:", res.nit, "x*:", res.x, "f(x*):", res.fun)

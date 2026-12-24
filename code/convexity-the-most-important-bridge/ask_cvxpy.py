import cvxpy as cp

x = cp.Variable()
for name, formula in {
    "x^2 + 3|x - 1|": x**2 + 3 * cp.abs(x - 1),
    "log(1 + x)": cp.log(1 + x),
    "max(20x, 30x - 400)": cp.maximum(20 * x, 30 * x - 400),
    "min(3x, 2x + 100)": cp.minimum(3 * x, 2 * x + 100),
    "sqrt(1 + x^2)": cp.sqrt(1 + x**2),
    "length of (1, x)": cp.norm(cp.hstack([1, x])),
}.items():
    print(f"{name:20} {formula.curvature.lower()}")

try:
    cp.Problem(cp.Minimize(x), [x**2 >= 4]).solve()
except cp.DCPError as error:
    print("x^2 >= 4:", str(error).splitlines()[0])

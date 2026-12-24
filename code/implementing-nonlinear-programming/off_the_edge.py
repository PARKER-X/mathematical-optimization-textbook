import warnings

import numpy as np
from scipy.optimize import minimize

warnings.simplefilter("ignore")  # we look at the results ourselves


def f(x):
    return x[0] - 3 * np.log(x[0])   # lowest at x = 3


def show(name, result):
    print(f"{name:12} success {result.success!s:5}  x {result.x.round(2)}"
          f"  value {result.fun:.4f}")


show("no limit", minimize(f, [10.0], method="BFGS"))
show("with limit", minimize(f, [10.0], method="L-BFGS-B",
                            bounds=[(1e-6, None)]))
# x = exp(u) is positive for every u
inner = minimize(lambda u: f(np.exp(u)), [np.log(10.0)], method="BFGS")
inner.x = np.exp(inner.x)
show("x = exp(u)", inner)

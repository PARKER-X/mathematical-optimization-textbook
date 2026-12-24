import numpy as np
from scipy.optimize import Bounds, LinearConstraint, milp

fixed, per_pallet, DEMAND = [500, 400, 700], [2, 3, 1], 60


def solve(big_m, presolve):
    # Variables: open or not for three depots, then pallets from each
    switch = np.hstack([-big_m * np.eye(3), np.eye(3)])
    return milp(
        fixed + per_pallet,
        integrality=[1, 1, 1, 0, 0, 0],
        bounds=Bounds(0, [1, 1, 1, np.inf, np.inf, np.inf]),
        constraints=[
            LinearConstraint([[0, 0, 0, 1, 1, 1]], DEMAND, DEMAND),
            LinearConstraint(switch, ub=0),
        ],
        options={"presolve": presolve},
    )


for big_m, presolve in [(60, False), (1e4, False), (1e8, False), (1e8, True)]:
    plan = solve(big_m, presolve)
    print(f"M = {big_m:.0e}, presolve {str(presolve):5}: cost {plan.fun:.2f}",
          "switches", " ".join(f"{z + 0.0:.7f}" for z in plan.x[:3]))

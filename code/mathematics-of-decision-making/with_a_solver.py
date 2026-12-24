import numpy as np
from scipy.optimize import Bounds, LinearConstraint, milp

from projects import BUDGET, PROJECTS

cost, benefit = np.array(list(PROJECTS.values())).T
answer = milp(
    -benefit,  # milp minimizes
    constraints=LinearConstraint(cost, ub=BUDGET),
    integrality=np.ones(len(cost)),  # whole numbers only
    bounds=Bounds(0, 1),  # so each is 0 or 1: no or yes
)
chosen = [name for name, x in zip(PROJECTS, answer.x) if x > 0.5]
print(chosen, "bring", round(-answer.fun), "thousand USD")
print("proved: nothing brings more than", round(-answer.mip_dual_bound, 2))

import cvxpy as cp
import numpy as np

from by_equations import COVARIANCE, FUNDS, MEAN, least_risk

share = cp.Variable(4, nonneg=True)
target, largest = cp.Parameter(), cp.Parameter()
problem = cp.Problem(
    cp.Minimize(cp.quad_form(share, COVARIANCE)),
    [cp.sum(share) == 1, MEAN @ share >= target, share <= largest],
)

for goal, most in [(0.11, 1), (0.11, 0.3), (0.14, 1), (0.18, 0.3)]:
    target.value, largest.value = goal, most
    problem.solve(solver=cp.CLARABEL)
    if problem.status != cp.OPTIMAL:
        print(f"{goal:.0%} with at most {most:.0%} in a fund: {problem.status}")
        continue
    swing = np.sqrt(problem.value)
    mix = ", ".join(f"{name} {w:.1%}" for name, w in zip(FUNDS, share.value))
    print(f"{goal:.0%} with at most {most:.0%} in a fund: swing {swing:.2%}, {mix}")
    if most == 1:
        assert abs(swing - least_risk(goal)[0]) < 1e-6

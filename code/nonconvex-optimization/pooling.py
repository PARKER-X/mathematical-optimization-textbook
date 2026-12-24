import numpy as np
from scipy.optimize import linprog, minimize

# Farm A: 3 % sugar, 6 USD. B: 1 %, 13 USD. Both go into one tank.
# Farm C: 2 %, 10 USD, by pipe. Drink X: at most 2.5 %, 9 USD, 100 units.
# Drink Y: at most 1.5 %, 15 USD, 200 units.
# Plan: a, b, tank to X, tank to Y, C to X, C to Y
PROFIT = np.array([-6, -13, 9, 15, 9 - 10, 15 - 10])
SELL = [[0, 0, 1, 0, 1, 0], [0, 0, 0, 1, 0, 1]]


def with_share(p):
    """The best plan if the tank has p percent sugar: a linear program."""
    return linprog(-PROFIT, A_ub=SELL + [[0, 0, p - 2.5, 0, -0.5, 0],
                                         [0, 0, 0, p - 1.5, 0, 0.5]],
                   b_ub=[100, 200, 0, 0],
                   A_eq=[[1, 1, -1, -1, 0, 0], [3, 1, -p, -p, 0, 0]],
                   b_eq=[0, 0])


def local(start):
    """A method that looks nearby, from a random plan. Last entry: p."""
    limits = [{"type": "eq", "fun": lambda v: v[0] + v[1] - v[2] - v[3]},
              {"type": "eq",
               "fun": lambda v: 3 * v[0] + v[1] - v[6] * (v[2] + v[3])},
              {"type": "ineq", "fun": lambda v: 100 - v[2] - v[4]},
              {"type": "ineq", "fun": lambda v: 200 - v[3] - v[5]},
              {"type": "ineq", "fun": lambda v: 0.5 * v[4]
               + (2.5 - v[6]) * v[2]},
              {"type": "ineq", "fun": lambda v: -0.5 * v[5]
               + (1.5 - v[6]) * v[3]}]
    return minimize(lambda v: -PROFIT @ v[:6], start, constraints=limits,
                    bounds=[(0, 300)] * 6 + [(1, 3)], options={"maxiter": 500})


rng = np.random.default_rng(1)
ends = []
for _ in range(200):
    r = local(np.append(rng.uniform(0, 200, 6), rng.uniform(1, 3)))
    if r.success:
        ends.append(round(-r.fun))
best = max(ends)
others = [value for value in ends if value < best]
print(f"{len(ends) - len(others)} of {len(ends)} local searches end at {best}")
print(f"the other {len(others)} end between {min(others)} and {max(others)}")
print("profit by sugar in the tank")
for p in (1, 1.25, 1.5, 1.75, 2, 2.5, 3):
    print(f"   {p:4} %: {round(-with_share(p).fun, 1) + 0:6.1f}")

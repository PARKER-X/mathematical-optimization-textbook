import numpy as np
from scipy.optimize import linprog

# A machine: new, good, worn, bad, broken. Each week: run it or repair it.
earn = np.array([10, 9, 7, 4, 0])
REPAIR, G = 12, 0.9
run = 0.7 * np.eye(5) + 0.3 * np.eye(5, k=1)
run[4, 4] = 1
fix = np.zeros((5, 5))
fix[:, 0] = 1
gain = np.array([earn, np.full(5, -REPAIR)])
P = np.array([run, fix])


def show(choice):
    return "".join("RF"[a] for a in choice)  # Run or Fix


# 1. Repeat the equation until nothing changes
V = np.zeros(5)
for n in range(1, 1000):
    Q = gain + G * P @ V
    if n in (1, 2, 5, 10):
        print(f"round {n:2}:", show(Q.argmax(0)), Q.max(0).round(1))
    change, V = abs(Q.max(0) - V).max(), Q.max(0)
    if change < 1e-6:
        break
print(f"round {n}:", show(Q.argmax(0)), V.round(1))

# 2. Take a policy, compute its exact value, improve it
choice = np.zeros(5, int)
while True:
    mine = P[choice, range(5)], gain[choice, range(5)]
    value = np.linalg.solve(np.eye(5) - G * mine[0], mine[1])
    print("policy", show(choice), value.round(1))
    better = (gain + G * P @ value).argmax(0)
    if (better == choice).all():
        break
    choice = better

# 3. A linear program: how often are we in each state with each choice?
flow = np.hstack([np.eye(5) - P[a].T for a in (0, 1)])
A_eq, b_eq = np.vstack([flow, np.ones(10)]), [0] * 5 + [1]
for limit in (1, 0.08):
    x = linprog(-gain.ravel(), A_eq=A_eq, b_eq=b_eq,
                A_ub=[[0] * 5 + [1] * 5], b_ub=[limit])
    print(f"repairs in at most {limit:.0%} of all weeks:",
          f"{-x.fun:.3f} a week")
    print("  run", x.x[:5].round(3), " repair", x.x[5:].round(3))

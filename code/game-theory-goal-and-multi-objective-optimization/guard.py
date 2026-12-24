import numpy as np
from scipy.optimize import linprog

# One guard, three stations. A thief who meets no guard takes 9, 6 or 3.
loss = np.array([9, 6, 3]) * (1 - np.eye(3))  # row: guard, column: thief

# The guard: chances p, and a loss v that no choice of the thief exceeds
A = np.hstack([loss.T, -np.ones((3, 1))])
guard = linprog([0, 0, 0, 1], A_ub=A, b_ub=[0] * 3,
                A_eq=[[1, 1, 1, 0]], b_eq=[1])
print("guard:", guard.x[:3].round(2), " loss:", round(guard.fun, 2))
print("thief:", -guard.ineqlin.marginals.round(2))
print("each station:", (guard.x[:3] @ loss).round(2))

# Nobody solves anything. Both answer what the other did so far.
seen_guard, seen_thief = np.zeros(3), np.zeros(3)
g, t, total = 0, 0, 0
for n in range(1, 100_001):
    seen_guard[g] += 1
    seen_thief[t] += 1
    total += loss[g, t]
    g, t = (loss @ seen_thief).argmin(), (seen_guard @ loss).argmax()
    if n in (10, 1000, 100_000):
        print(f"{n:7,} nights: guard {(seen_guard / n).round(2)},",
              f"loss {total / n:.2f}")

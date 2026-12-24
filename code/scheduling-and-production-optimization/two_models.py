import numpy as np
from scipy.optimize import linprog, milp

# length, earliest start, due
jobs = [(3, 0, 4), (4, 1, 7), (2, 3, 6)]
n, T = len(jobs), 12

# Model 1: starts s, delays d, and a switch for each pair
pairs = [(0, 1), (0, 2), (1, 2)]
A, b = [], []
for j, (length, _, due) in enumerate(jobs):
    row = np.zeros(9)
    row[j], row[3 + j] = 1, -1
    A.append(row)
    b.append(due - length)
for k, (i, j) in enumerate(pairs):
    for first, second, sign in ((i, j, 1), (j, i, -1)):
        row = np.zeros(9)
        row[first], row[second], row[6 + k] = 1, -1, sign * T
        A.append(row)
        b.append((T if sign > 0 else 0) - jobs[first][0])
cost = np.r_[np.zeros(3), np.ones(3), np.zeros(3)]
low = np.r_[[job[1] for job in jobs], np.zeros(6)]
high = np.r_[np.full(6, T), np.ones(3)]
lp = linprog(cost, A, b, bounds=np.c_[low, high])
ip = milp(cost, constraints=(A, -np.inf, b), bounds=(low, high),
          integrality=np.r_[np.zeros(6), np.ones(3)])
print("switches:", round(lp.fun, 3), "then", round(ip.fun, 3))

# Model 2: x[j, t] is 1 if job j starts at time t
starts = [(j, t) for j, (length, early, _) in enumerate(jobs)
          for t in range(early, T - length + 1)]
cost = [max(0, t + jobs[j][0] - jobs[j][2]) for j, t in starts]
once = [[i == j for i, _ in starts] for j in range(n)]
busy = [[s <= t < s + jobs[j][0] for j, s in starts] for t in range(T)]
A = np.array(once + busy, dtype=float)
low, high = np.r_[np.ones(n), np.zeros(T)], np.ones(n + T)
lp = milp(cost, constraints=(A, low, high), bounds=(0, 1))
ip = milp(cost, constraints=(A, low, high), bounds=(0, 1), integrality=1)
print("a slot for each hour:", round(lp.fun, 3), "then", round(ip.fun, 3))
print("starts:", [t for (_, t), x in zip(starts, ip.x) if x > 0.5])

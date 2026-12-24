from random import Random

import numpy as np

names = ["trial", "paying", "at risk"]
P = np.array([[0.5, 0.4, 0.1], [0, 0.8, 0.2], [0.2, 0.3, 0.5]])

print("start with only trials, or only paying customers:")
for month in (1, 2, 4, 8, 16):
    power = np.linalg.matrix_power(P, month)
    print(f"{month:3} months", power[0].round(3), power[1].round(3))

# The shares that stay the same: share = share @ P, and their sum is 1
A = np.vstack([P.T - np.eye(3), np.ones(3)])
share = np.linalg.lstsq(A, [0, 0, 0, 1], rcond=None)[0]
print("equations:", dict(zip(names, share.round(3).tolist())))

# One single customer for a very long time
dice, here, seen = Random(5), 0, [0, 0, 0]
for _ in range(200_000):
    here = dice.choices(range(3), P[here])[0]
    seen[here] += 1
print("one customer:", [round(s / 200_000, 3) for s in seen])

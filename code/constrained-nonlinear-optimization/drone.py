import numpy as np
from scipy.optimize import minimize, nnls

FIRE = np.array([6.0, 5.0])


def distance2(p):
    return ((p - FIRE) ** 2).sum()


def stop(reach2=25.0, line=10.0):
    walls = [{"type": "ineq", "fun": lambda p: reach2 - p @ p},
             {"type": "ineq", "fun": lambda p: line - p[0] - 2 * p[1]}]
    return minimize(distance2, [1, 1], constraints=walls,
                    options={"ftol": 1e-12}).x


p = stop()
pull = 2 * (FIRE - p)
normals = np.column_stack([2 * p, [1, 2]])  # of the reach and of the line
push, left = nnls(normals, pull)
print("stops at", p.round(4), " squared distance", round(distance2(p), 4))
print("pull", pull.round(4), " pushes", push.round(4),
      " force left", round(left, 6))

print("\nprices, measured by moving each limit by 0.01")
base = distance2(p)
print("  reach:", round((base - distance2(stop(reach2=25.01))) / 0.01, 3))
print("  line: ", round((base - distance2(stop(line=10.01))) / 0.01, 3))

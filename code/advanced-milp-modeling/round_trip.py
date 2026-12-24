from math import dist

import highspy
import numpy as np

# A technician visits 25 customers and comes back. Which way is the shortest?
places = np.random.default_rng(6).integers(0, 100, (26, 2))
N = len(places)
pairs = [(i, j) for i in range(N) for j in range(i)]

h = highspy.Highs()
h.silent()
h.setOptionValue("threads", 1)
road = {p: h.addBinary() for p in pairs}
for i in range(N):
    h.addConstr(sum(one for p, one in road.items() if i in p) == 2)
length = sum(dist(places[i], places[j]) * one for (i, j), one in road.items())


def circles(used):
    left, found = set(range(N)), []
    while left:
        circle, new = set(), {min(left)}
        while new:
            circle |= new
            new = {k for p in used if new & set(p) for k in p} - circle
        found.append(circle)
        left -= circle
    return found


added = 0
for step in range(1, 30):
    h.minimize(length)
    used = [p for p, one in road.items() if h.val(one) > 0.5]
    parts = circles(used)
    print(f"round {step}: {h.getObjectiveValue():6.1f} km, sizes of the circles",
          sorted(map(len, parts)))
    if len(parts) == 1:
        break
    for part in parts:  # at least two roads must leave each circle
        out = [one for p, one in road.items() if len(part & set(p)) == 1]
        h.addConstr(sum(out) >= 2)
        added += 1
print(f"{added} limits were enough, of {2 ** (N - 1) - 1 - N:,}")

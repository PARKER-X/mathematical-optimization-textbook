import numpy as np

x = np.array([1e-8, 10 + 1e-10, 25.0])  # the basic variables
d = np.array([1e-9, 1.0, 2.0])          # how fast each of them falls
names = ["a", "b", "c"]

ratios = x / d
plain = int(ratios.argmin())
print("ratios:", *(f"{name} {ratio:.10f}" for name, ratio in zip(names, ratios)))
print(f"exact test: {names[plain]} leaves, and its row is divided by {d[plain]:g}")

tolerance = 1e-7
furthest = ((x + tolerance) / d).min()              # first pass: how far if every variable may be a little below zero
near = np.flatnonzero(ratios <= furthest)           # second pass: all rows that are reached by then ...
harris = int(near[d[near].argmax()])                # ... and among them the largest divisor
print(f"Harris: {[names[i] for i in near]} are reached within {furthest:.7f}, {names[harris]} leaves, divided by {d[harris]:g}")
print(f"the lowest value after this step is {(x - ratios[harris] * d).min():.1e}")

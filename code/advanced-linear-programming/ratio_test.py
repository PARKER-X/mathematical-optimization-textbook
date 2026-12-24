import numpy as np

x = np.array([1e-8, 10 + 1e-10, 25.0])  # the basic variables
d = np.array([1e-9, 1.0, 2.0])          # how fast each of them falls
names = ["a", "b", "c"]

ratios = x / d
plain = int(ratios.argmin())
for name, ratio in zip(names, ratios):
    print(f"ratio of {name}: {ratio:.10f}")
print(f"exact test: {names[plain]} leaves, divided by {d[plain]:g}")

tolerance = 1e-7
# First pass: how far, if every variable may be a little below zero?
furthest = ((x + tolerance) / d).min()
# Second pass: of all rows reached by then, take the largest divisor
near = np.flatnonzero(ratios <= furthest)
harris = int(near[d[near].argmax()])
print(f"Harris: {[names[i] for i in near]} are reached within {furthest:.7f}")
print(f"  {names[harris]} leaves, divided by {d[harris]:g}")
lowest = (x - ratios[harris] * d).min()
print(f"  the lowest value after this step is {lowest:.1e}")

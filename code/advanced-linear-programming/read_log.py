import os
import tempfile

import highspy
import numpy as np

# 40 products and 20 machines, with the kind of rows that real data brings
rng = np.random.default_rng(4)
n, m = 40, 20
A = rng.integers(1, 9, (m, n)) * (rng.random((m, n)) < 0.3)
hours, profit = rng.integers(100, 4000, m), rng.integers(5, 50, n)
most = np.where(rng.random(n) < 0.6, rng.integers(5, 60, n), 10**6)

h = highspy.Highs()
h.silent()
x = [h.addVariable(ub=float(most[j])) for j in range(n)]
for i in range(m):
    row = sum(int(A[i, j]) * x[j] for j in range(n) if A[i, j])
    h.addConstr(row <= float(hours[i]))
for j in range(10):
    h.addConstr(1 * x[j] <= 30)    # an upper bound, written as a row
for j in range(10, 14):
    h.addConstr(1 * x[j] == 5)     # orders that are fixed already
h.addConstr(sum(x) <= 100_000_000)  # "no more than the warehouse holds"

log = os.path.join(tempfile.mkdtemp(), "log.txt")
h.setOptionValue("output_flag", True)
h.setOptionValue("log_to_console", False)
h.setOptionValue("log_file", log)
h.maximize(sum(int(profit[j]) * x[j] for j in range(n)))

wanted = ("LP has", "Coefficient", "  Matrix", "  Cost", "  Bound", "  RHS",
          "Presolve red", "Using", "  Iteration", "       ", "Model", "Simplex")
seen = set()
with open(log) as file:
    for line in file:
        line = line.rstrip()
        if line.startswith(wanted) and line not in seen:
            seen.add(line)
            # The last word of a line about steps is a time, which differs
            timed = line.endswith("s") and ":" in line
            print(line.rsplit(" ", 1)[0] if timed else line)

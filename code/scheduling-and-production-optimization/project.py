import numpy as np
from scipy.optimize import linprog

# name: (days, what comes before, days that can be saved, USD per day)
tasks = {"A": (3, "", 1, 500), "B": (5, "A", 2, 100), "C": (4, "A", 2, 300),
         "D": (2, "BC", 0, 0), "E": (6, "C", 4, 200), "F": (3, "DE", 1, 800)}

start = {}
for name, (days, before, *_) in tasks.items():
    start[name] = max((start[b] + tasks[b][0] for b in before), default=0)
end = max(start[n] + tasks[n][0] for n in tasks)
latest = {}
for name in reversed(tasks):
    after = [latest[n] for n in tasks if name in tasks[n][1]]
    latest[name] = min(after, default=end) - tasks[name][0]
print("the project needs", end, "days")
print("spare days:", {n: latest[n] - start[n] for n in tasks})


def hurry(deadline):
    """Variables: the start and the saved days of each task."""
    names, n = list(tasks), len(tasks)
    A, b = [], []
    for j, name in enumerate(names):
        days, before = tasks[name][:2]
        for i in map(names.index, before):  # start i + days i <= start j
            row = np.zeros(2 * n)
            row[i], row[n + i], row[j] = 1, -1, -1
            A.append(row)
            b.append(-tasks[names[i]][0])
        row = np.zeros(2 * n)
        row[j], row[n + j] = 1, -1
        A.append(row)
        b.append(deadline - days)
    cost = np.r_[np.zeros(n), [task[3] for task in tasks.values()]]
    bounds = [(0, None)] * n + [(0, task[2]) for task in tasks.values()]
    result = linprog(cost, A, b, bounds=bounds)
    saved = {m: int(round(x)) for m, x in zip(names, result.x[n:]) if x > 0.5}
    return round(result.fun), saved


for deadline in range(16, 9, -1):
    print(deadline, "days:", *hurry(deadline))

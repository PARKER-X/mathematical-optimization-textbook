import highspy
import numpy as np

rng = np.random.default_rng(7)
rows, columns = 300, 600
A = rng.integers(1, 10, (rows, columns)) * (rng.random((rows, columns)) < 0.05)
A[rng.integers(0, rows, columns), np.arange(columns)] = 5
right = rng.integers(500, 2000, rows).astype(float)
profit = rng.integers(20, 60, columns).astype(float)


def model(right):
    h = highspy.Highs()
    h.silent()
    h.setOptionValue("presolve", "off")  # so that both work on the same model
    x = [h.addVariable() for _ in range(columns)]
    for row, limit in zip(A, right):
        used = np.flatnonzero(row)
        h.addConstr(sum(int(row[j]) * x[j] for j in used) <= limit)
    h.maximize(sum(profit[j] * x[j] for j in range(columns)))
    return h


kept = model(right)
print(f"first solve: {kept.getInfo().simplex_iteration_count} steps")
restarted, fresh = [], []
for day in range(5):
    scarce = np.flatnonzero(np.array(kept.getSolution().row_dual) > 1e-6)
    i = int(rng.choice(scarce))
    right[i] *= 0.8  # one scarce resource loses a fifth
    kept.changeRowBounds(i, -highspy.kHighsInf, right[i])
    kept.run()
    new = model(right)
    assert abs(kept.getObjectiveValue() - new.getObjectiveValue()) < 1e-4
    restarted.append(kept.getInfo().simplex_iteration_count)
    fresh.append(new.getInfo().simplex_iteration_count)
print(f"after each change, from the old basis: {restarted} steps")
print(f"after each change, from the beginning: {fresh} steps")

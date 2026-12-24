import numpy as np
from scipy.optimize import linprog

need = np.array([20, 60, 10, 50, 70, 15])
setup, keep, T = 80, 1, 6

# Columns: amounts x, stock s, switches y. Goal: setups and stock
goal = np.concatenate([np.zeros(T), np.full(T, keep), np.full(T, setup)])
flow = np.hstack([np.eye(T), np.eye(T, k=-1) - np.eye(T), np.zeros((T, T))])
rows = list(np.hstack([np.eye(T), np.zeros((T, T)), -need.sum() * np.eye(T)]))
limits = [0.0] * T
bounds = [(0, None)] * 12 + [(0, 1)] * 6

for step in range(20):
    lp = linprog(goal, A_ub=rows, b_ub=limits, A_eq=flow, b_eq=need,
                 bounds=bounds)
    x, y = lp.x[:T], lp.x[-T:]
    new = 0
    for last in range(T):  # demand of the weeks up to `last`
        total = need[:last + 1].sum()
        # What a setup in week t can still be good for
        useful = np.array([need[t:last + 1].sum() for t in range(T)])
        # In each week take the smaller one of the two
        by_amount = x <= useful * y
        if np.minimum(x, useful * y).sum() < total - 1e-6:
            in_time = np.arange(T) <= last
            cut = np.concatenate([by_amount & in_time, np.zeros(T),
                                  np.where(by_amount, 0, useful)])
            rows.append(-cut)
            limits.append(-total)
            new += 1
    print(f"round {step}  bound {lp.fun:7.2f}  new cuts {new}")
    if new == 0:
        break
print("Set up in weeks", *(t + 1 for t in range(T) if y[t] > 0.5))

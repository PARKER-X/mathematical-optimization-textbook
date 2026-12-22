import numpy as np
from scipy.optimize import linear_sum_assignment, linprog

# 1. Classical Hungarian Assignment (1955): 3 drivers -> 3 routes (min minutes)
travel_mins = np.array([[12, 18, 9], [14, 10, 16], [8, 15, 13]])
row_ind, col_ind = linear_sum_assignment(travel_mins)
print("Hungarian Min Travel Time:", int(travel_mins[row_ind, col_ind].sum()), "mins")

# 2. Dantzig Linear Program (1947) solved via modern HiGHS (MIT):
# max 40*x1 + 50*x2  s.t.  2*x1 + x2 <= 100, x1 + 2*x2 <= 80, x >= 0
res = linprog(c=[-40, -50], A_ub=[[2, 1], [1, 2]], b_ub=[100, 80], method="highs")
print("LP Max Profit:", -res.fun, "USD at x* =", res.x.tolist())

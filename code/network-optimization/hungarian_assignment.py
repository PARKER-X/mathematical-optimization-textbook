import numpy as np
from scipy.optimize import linear_sum_assignment

cost_matrix = np.array([
    [8, 4, 2, 6],
    [0, 9, 5, 5],
    [3, 8, 9, 2],
    [4, 3, 1, 0],
])

# O(n^3) exact Hungarian (Jonker-Volgenant) solver in SciPy
row_ind, col_ind = linear_sum_assignment(cost_matrix)
total_cost = cost_matrix[row_ind, col_ind].sum()

for r, c in zip(row_ind, col_ind):
    print(f"Tech {r + 1} -> Call {c + 1} (cost = {cost_matrix[r, c]})")
print("Optimal Assignment Cost:", total_cost)

import numpy as np
from scipy.optimize import linprog
from scipy.sparse import coo_array

# 200 depots, 500 shops, a cost for each of the 100,000 pairs
rng = np.random.default_rng(1)
cost = rng.integers(1, 100, size=(200, 500))
need = rng.integers(5, 20, size=500)
stock = np.full(200, need.sum() // 150)

# Cell (depot, shop) is column depot * 500 + shop. It stands in the row
# of its depot, and in the row of its shop.
depot, shop = np.indices(cost.shape).reshape(2, -1)
column = np.arange(cost.size)
one = np.ones(cost.size)
leaves = coo_array((one, (depot, column))).tocsr()
arrives = coo_array((one, (shop, column))).tocsr()
print("numbers in a full table:", (200 + 500) * cost.size)
print("numbers that are not 0: ", leaves.nnz + arrives.nnz)

result = linprog(cost.ravel(), A_ub=leaves, b_ub=stock,
                 A_eq=arrives, b_eq=need)
plan = result.x.reshape(cost.shape)
print(result.message.split("(")[0], round(result.fun))
print("pairs that are used:", int((plan > 1e-6).sum()))

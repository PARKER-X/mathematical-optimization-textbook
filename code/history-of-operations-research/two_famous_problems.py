from itertools import permutations

from scipy.optimize import linear_sum_assignment, linprog

# Three drivers and three districts: minutes for each pair
minutes = [[12, 18, 9], [14, 10, 16], [8, 15, 13]]
drivers, districts = linear_sum_assignment(minutes)
print("districts:", [int(d) + 1 for d in districts], end="  ")
print("minutes:", sum(minutes[i][j] for i, j in zip(drivers, districts)))

# With three drivers we can check all 6 ways ourselves
print("all ways:", sorted(
    sum(minutes[i][j] for i, j in enumerate(way))
    for way in permutations(range(3))
))

# The workshop: 40 USD per valve, 50 USD per pump, 100 and 80 hours
week = linprog([-40, -50], A_ub=[[2, 1], [1, 2]], b_ub=[100, 80])
print("valves and pumps:", week.x.tolist(), " profit:", -week.fun)

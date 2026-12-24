from scipy.optimize import linprog

# The workshop. linprog only minimizes, so the profits go in with a minus sign
answer = linprog([-40, -50], A_ub=[[2, 1], [1, 2]], b_ub=[100, 80])
print("value", answer.fun, "marginals", answer.ineqlin.marginals)
print("profit", -answer.fun, "prices", -answer.ineqlin.marginals)

# Three power plants: meet a demand of 260 MW at the lowest cost
cost, capacity = [20, 35, 80], [150, 100, 200]
answer = linprog(
    cost, A_eq=[[1, 1, 1]], b_eq=[260],
    bounds=[(0, limit) for limit in capacity],
)
print("plan", answer.x, "cost", answer.fun)
print("price of energy", answer.eqlin.marginals,
      "of capacity", answer.upper.marginals)
bill = 260 * answer.eqlin.marginals[0] + answer.upper.marginals @ capacity
print("bill at these prices", bill)

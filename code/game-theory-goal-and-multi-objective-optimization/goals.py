from scipy.optimize import linprog

# Make x and y with 2x + y <= 40 and x + 2y <= 50. Three wishes:
# profit 30x + 20y of at least 750, x at least 15, y at most 12.
# Columns: x, y, profit missing, x missing, y too much
rules = [[2, 1, 0, 0, 0], [1, 2, 0, 0, 0],
         [-30, -20, -1, 0, 0], [-1, 0, 0, -1, 0], [0, 1, 0, 0, -1]]
right = [40, 50, -750, -15, 12]


def best(cost, more=(), limits=()):
    return linprog(cost, A_ub=rules + list(more), b_ub=right + list(limits))


def show(name, x):
    print(f"{name:24} x {x[0]:.0f}, y {x[1]:.0f}, profit "
          f"{30 * x[0] + 20 * x[1]:.0f}, missed {x[2:].round(1)}")


show("weights 1, 15, 10:", best([0, 0, 1, 15, 10]).x)
show("weights 3, 15, 10:", best([0, 0, 3, 15, 10]).x)

# In order: first the profit, then x, then y. Keep what is reached.
more, limits = [], []
for goal in (2, 3, 4):
    cost = [int(i == goal) for i in range(5)]
    result = best(cost, more, limits)
    more, limits = more + [cost], limits + [result.fun]
show("one after the other:", result.x)

# Several plans: how much profit is possible for each limit on y?
for limit in (20, 16, 12, 8, 4):
    x = linprog([-30, -20], A_ub=[[2, 1], [1, 2]], b_ub=[40, 50],
                bounds=[(0, None), (0, limit)])
    print(f"  y at most {limit:2}: profit {-x.fun:.0f}")

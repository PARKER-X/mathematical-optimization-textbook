from scipy.optimize import linprog

SHOPS = [1, 2, 3, 7, 14]  # house numbers, in km along the street
n = len(SHOPS)

# Variables: the place x, then a distance d_i for each shop.
# d_i >= x - shop_i  and  d_i >= shop_i - x, written with <=.
rows, limits = [], []
for i, shop in enumerate(SHOPS):
    for sign in (1, -1):
        row = [sign] + [0] * n
        row[1 + i] = -1
        rows.append(row)
        limits.append(sign * shop)
total = linprog([0] + [1] * n, A_ub=rows, b_ub=limits)
print("shortest total distance: at", total.x[0], "km, total", total.fun)

# Only the longest distance counts: all shops share one variable d.
rows = [[sign, -1] for shop in SHOPS for sign in (1, -1)]
longest = linprog([0, 1], A_ub=rows, b_ub=limits)
print("shortest longest way:    at", longest.x[0], "km, longest", longest.fun)

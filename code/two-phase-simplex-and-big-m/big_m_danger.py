import numpy as np


def big_m(costs, A, b, M, count):
    """The simplex method in ordinary floating-point numbers.

    The last `count` columns are artificial and cost M.
    """
    m, n = A.shape
    c = np.array(costs + [M] * count)
    basis = list(range(n - m, n))
    T = np.vstack([np.append(c, 0.0), np.column_stack([A, b])])
    for i, j in enumerate(basis):
        T[0] -= c[j] * T[i + 1]
    while T[0, :-1].min() < -1e-9:
        j = int(T[0, :-1].argmin())
        rows = [i for i in range(1, m + 1) if T[i, j] > 1e-12]
        r = min(rows, key=lambda i: (T[i, -1] / T[i, j], i))
        T[r] /= T[r, j]
        for i in range(m + 1):
            if i != r:
                T[i] -= T[i, j] * T[r]
        basis[r - 1] = j
    x = np.zeros(n)
    x[basis] = T[1:, -1]
    return x, -T[0, -1], c @ x


# Large and small loaves, loaves more than needed, two artificial variables.
# The best plan is (0, 6), for 12.
dough = np.array([[1.0, 1, -1, 1, 0], [2, 1, 0, 0, 1]]), np.array([4.0, 6])
print("dough         plan      missing   cost says   cost is")
for M in [1, 3, 100, 1e6, 1e12, 1e16, 1e17]:
    x, says, really = big_m([5.0, 2.0, 0.0], *dough, M, 2)
    print(f"M = {M:<8g} {x[:2] + 0.0}  {x[3:] + 0.0}  {says:8g}  {really:8g}")

# Own and agency nurses, one surplus, one slack, one artificial variable.
# The best plan is (4, 2), for 1,400.
clinic = np.array([[1.0, 0, 0, 1, 0], [1, 1, -1, 0, 1]]), np.array([4.0, 6])
print("clinic        plan      missing   cost says   cost is")
for M in [100, 250, 301, 1e6, 1e17, 1e18]:
    x, says, really = big_m([200.0, 300.0, 0.0, 0.0], *clinic, M, 1)
    print(f"M = {M:<8g} {x[:2] + 0.0}  {x[4:] + 0.0}  {says:8g}  {really:8g}")

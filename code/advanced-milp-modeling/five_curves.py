import highspy
import numpy as np

# Freight from 5 plants to 5 cities. The more you send, the less a ton costs.
rng = np.random.default_rng(1)
stock, need = [90, 80, 70, 60, 50], [85, 75, 65, 55, 45]
a = np.array([0, 10, 25, 50, 90.0])
price = np.sort(rng.integers(5, 60, (25, 4)), axis=1)[:, ::-1].astype(float)


def big_m(h, a, f, s):
    x, c = h.addVariable(0, a[-1]), h.addVariable()
    z = [h.addBinary() for _ in s]
    h.addConstr(sum(z) == 1)
    for k, one in enumerate(z):
        over = max(f[k] + s[k] * (a - a[k]) - f)  # smallest valid M
        h.addConstr(x >= a[k] * one)
        h.addConstr(x <= a[k + 1] + (a[-1] - a[k + 1]) * (1 - one))
        h.addConstr(c >= f[k] + s[k] * (x - a[k]) - over * (1 - one))
    return x, c


def weights(h, a, f):
    w = [h.addVariable(0, 1) for _ in a]
    h.addConstr(sum(w) == 1)
    return w, sum(v * p for v, p in zip(w, a)), sum(v * p for v, p in zip(w, f))


def neighbors(h, a, f, s):
    w, x, c = weights(h, a, f)
    z = [h.addBinary() for _ in s]
    h.addConstr(sum(z) == 1)
    for j, one in enumerate(w):
        h.addConstr(one <= sum(z[max(j - 1, 0):j + 1]))
    return x, c


def two_bits(h, a, f, s):
    w, x, c = weights(h, a, f)
    p, q = h.addBinary(), h.addBinary()
    h.addConstr(w[0] + w[1] <= p)
    h.addConstr(w[3] + w[4] <= 1 - p)
    h.addConstr(w[2] <= q)
    h.addConstr(w[0] + w[4] <= 1 - q)
    return x, c


def one_piece(h, a, f, s):
    z = [h.addBinary() for _ in s]
    x = [h.addVariable() for _ in s]
    h.addConstr(sum(z) == 1)
    for k, one in enumerate(z):
        h.addConstr(x[k] >= a[k] * one)
        h.addConstr(x[k] <= a[k + 1] * one)
    fixed = f[:-1] - s * a[:-1]
    return sum(x), sum(v * r + b * y for v, r, b, y in zip(x, s, fixed, z))


def fill_up(h, a, f, s):
    part = [h.addVariable(0, 1) for _ in s]
    for before, after in zip(part, part[1:]):
        full = h.addBinary()
        h.addConstr(full <= before)
        h.addConstr(after <= full)
    return tuple(sum(p * d for p, d in zip(part, np.diff(v))) for v in (a, f))


print("model        limits  columns   bound    best  boxes")
for model in (big_m, neighbors, two_bits, one_piece, fill_up):
    h = highspy.Highs()
    h.silent()
    h.setOptionValue("threads", 1)
    h.setOptionValue("presolve", "off")
    x, c = [], []
    for s in price:
        send, cost = model(h, a, np.append(0, np.cumsum(s * np.diff(a))), s)
        x.append(send)
        c.append(cost)
    for i in range(5):
        h.addConstr(sum(x[5 * i:5 * i + 5]) <= stock[i])
        h.addConstr(sum(x[i::5]) == need[i])
    goal = sum(c)
    h.setOptionValue("solve_relaxation", True)
    h.minimize(goal)
    bound = h.getObjectiveValue()
    h.setOptionValue("solve_relaxation", False)
    h.run()
    boxes = h.getInfo().mip_node_count
    print(f"{model.__name__:12} {h.numConstrs:6} {h.numVariables:8} {bound:8.0f} {h.getObjectiveValue():7.0f} {boxes:6}")

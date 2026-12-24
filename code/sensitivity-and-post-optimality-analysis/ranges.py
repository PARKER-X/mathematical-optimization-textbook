import numpy as np

# The Apex workshop: columns valves, pumps, idle machining hours, idle assembly hours
c = np.array([40.0, 50.0, 0.0, 0.0])
A = np.array([[2.0, 1.0, 1.0, 0.0],
              [1.0, 2.0, 0.0, 1.0]])
b = np.array([100.0, 80.0])


def furthest(values, direction):
    """How far we can go in a direction before one of the values, all zero or more, becomes negative."""
    shrinks = direction < -1e-9
    return min(values[shrinks] / -direction[shrinks], default=np.inf)


def ranges(c, A, b, basis):
    """The ranges of an optimal basis of: maximize c x with A x = b and x >= 0."""
    inverse = np.linalg.inv(A[:, basis])
    x, y = inverse @ b, c[basis] @ inverse
    worse = y @ A - c  # what one unit of each column would cost: zero or more at an optimum

    rights = []
    for i in range(len(b)):
        move = inverse[:, i]  # how the basic variables react to one more unit of b[i]
        rights.append((b[i] - furthest(x, -move), b[i] + furthest(x, move)))

    costs = []
    others = [j for j in range(len(c)) if j not in basis]
    for j in range(len(c)):
        if j in basis:
            move = inverse[basis.index(j)] @ A[:, others]  # how the reduced costs react to one more in c[j]
            costs.append((c[j] - furthest(worse[others], -move), c[j] + furthest(worse[others], move)))
        else:
            costs.append((-np.inf, c[j] + worse[j]))
    return x, y, rights, costs


if __name__ == "__main__":
    x, y, rights, costs = ranges(c, A, b, [0, 1])
    print(f"plan {x.round(6)}, profit {c[:2] @ x:g} USD, prices {y.round(6)}\n")
    for name, value, price, (low, high) in zip(["machining hours", "assembly hours"], b, y, rights):
        print(f"{name:16}{value:4g}   price {price:2g} USD from {low:g} to {high:g}")
    for name, value, (low, high) in zip(["profit per valve", "profit per pump"], c, costs):
        print(f"{name:16}{value:4g}   same plan from {low:g} to {high:g} USD")

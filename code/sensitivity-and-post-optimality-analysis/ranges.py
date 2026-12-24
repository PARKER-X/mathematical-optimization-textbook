import numpy as np

# The Apex workshop: valves, pumps, idle machining hours, idle assembly hours
c = np.array([40.0, 50.0, 0.0, 0.0])
A = np.array([[2.0, 1.0, 1.0, 0.0],
              [1.0, 2.0, 0.0, 1.0]])
b = np.array([100.0, 80.0])


def furthest(values, direction):
    """How far we can go before one of the values becomes negative.

    All values are zero or more at the start.
    """
    shrinks = direction < -1e-9
    return min(values[shrinks] / -direction[shrinks], default=np.inf)


def ranges(c, A, b, basis):
    """The ranges of an optimal basis of: maximize c x, A x = b, x >= 0."""
    inverse = np.linalg.inv(A[:, basis])
    x, y = inverse @ b, c[basis] @ inverse
    # What one unit of each column would cost: zero or more at an optimum
    worse = y @ A - c

    rights = []
    for i in range(len(b)):
        # How the basic variables react to one more unit of b[i]
        move = inverse[:, i]
        rights.append((b[i] - furthest(x, -move), b[i] + furthest(x, move)))

    costs = []
    others = [j for j in range(len(c)) if j not in basis]
    for j in range(len(c)):
        if j in basis:
            # How the reduced costs react to one more in c[j]
            move = inverse[basis.index(j)] @ A[:, others]
            down = furthest(worse[others], -move)
            up = furthest(worse[others], move)
            costs.append((c[j] - down, c[j] + up))
        else:
            costs.append((-np.inf, c[j] + worse[j]))
    return x, y, rights, costs


if __name__ == "__main__":
    x, y, rights, costs = ranges(c, A, b, [0, 1])
    print(f"plan {x.round(6)}, profit {c[:2] @ x:g} USD, prices {y.round(6)}\n")
    names = ["machining hours", "assembly hours"]
    for name, value, price, (low, high) in zip(names, b, y, rights):
        print(f"{name:16}{value:4g}   price {price:2g} USD "
              f"from {low:g} to {high:g}")
    names = ["profit per valve", "profit per pump"]
    for name, value, (low, high) in zip(names, c, costs):
        print(f"{name:16}{value:4g}   same plan from {low:g} to {high:g} USD")

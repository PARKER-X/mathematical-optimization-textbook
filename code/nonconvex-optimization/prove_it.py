import numpy as np
from scipy.optimize import linprog

# a, b, tank to X and Y, C to X and Y, then p and p*(tank to X), p*(tank to Y)
PROFIT = np.array([-6, -13, 9, 15, -1, 5, 0, 0, 0])
MOST = {2: 100, 3: 200}  # what can flow to X and to Y


def bound(low, high, goal=PROFIT, at_least=None):
    """No plan with a share between low and high is better than this."""
    rows, rhs = [[0, 0, 1, 0, 1, 0, 0, 0, 0], [0, 0, 0, 1, 0, 1, 0, 0, 0],
                 [0, 0, -2.5, 0, -0.5, 0, 0, 1, 0],
                 [0, 0, 0, -1.5, 0, 0.5, 0, 0, 1]], [100, 200, 0, 0]
    for flow, most in MOST.items():  # four planes around each product w = p*y
        for sign, p0, y0 in ((-1, low, 0), (-1, high, most),
                             (1, high, 0), (1, low, most)):
            row = np.zeros(9)  # sign * (w - p0*y - y0*p + p0*y0) <= 0
            row[[flow + 5, flow, 6]] = sign, -sign * p0, -sign * y0
            rows.append(row)
            rhs.append(-sign * p0 * y0)
    if at_least is not None:
        rows.append(-PROFIT)
        rhs.append(-at_least)
    r = linprog(-goal, A_ub=rows, b_ub=rhs, b_eq=[0, 0],
                A_eq=[[1, 1, -1, -1, 0, 0, 0, 0, 0],
                      [3, 1, 0, 0, 0, 0, 0, -1, -1]],
                bounds=[(0, None)] * 6 + [(low, high)] + [(0, None)] * 2)
    return (-r.fun, r.x) if r.success else (-np.inf, None)


def plan(p):
    """A real plan: with a fixed share, the four planes are exact."""
    return bound(p, p)[0]


def search(low, high, best=-np.inf):
    boxes, count = [(*bound(low, high), low, high)], 0
    print(f"  {low:.2f} to {high:.2f}: no plan above {boxes[0][0]:6.2f}")
    while boxes:
        boxes.sort(key=lambda box: box[0])
        top, x, low, high = boxes.pop()
        if top <= best + 0.01:
            break
        count += 1
        best = max(best, plan(low), plan(high), plan(x[6]))
        middle = (low + high) / 2
        for ends in ((low, middle), (middle, high)):
            boxes.append((*bound(*ends), *ends))
            print(f"  {ends[0]:.2f} to {ends[1]:.2f}: "
                  f"no plan above {boxes[-1][0]:6.2f}, best so far {best:.2f}")
    print(f"  proved after {count} split: {best:.2f}")


print("split the range of the share")
search(1, 3)
share = np.eye(9)[6]
low = -bound(1, 3, -share, at_least=400)[0]
high = bound(1, 3, share, at_least=400)[0]
print(f"plans with a profit of 400 need a share from {low:.3f} to {high:.3f}")
low, high = 1, 3
for _ in range(8):
    low, high = (-bound(low, high, -share, at_least=700)[0],
                 bound(low, high, share, at_least=700)[0])
print(f"plans with 700, tightened 8 times: from {low:.3f} to {high:.3f}")

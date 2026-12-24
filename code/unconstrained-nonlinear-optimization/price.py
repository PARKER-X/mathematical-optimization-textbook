from math import exp, sqrt

from scipy.optimize import minimize_scalar

# A cup costs us 1 USD. At price p we sell 600 / (1 + e^(p - 3)) cups a day.


def profit(p):
    return (p - 1) * 600 / (1 + exp(p - 3))


def slope(p):
    share = 1 / (1 + exp(p - 3))
    return 600 * share - (p - 1) * 600 * share * (1 - share)


def bend(p, h=1e-5):
    return (slope(p + h) - slope(p - h)) / (2 * h)


# Halving: the slope says on which side the top is
low, high = 1.0, 6.0
for k in range(5):
    middle = (low + high) / 2
    low, high = (middle, high) if slope(middle) > 0 else (low, middle)
    print(f"halving {k + 1}: between {low:.4f} and {high:.4f}")

# Golden section: only values, and one new value per step
g = (sqrt(5) - 1) / 2
low, high = 1.0, 6.0
a, b = high - g * (high - low), low + g * (high - low)
fa, fb = profit(a), profit(b)
for k in range(5):
    if fa < fb:
        low, a, fa = a, b, fb
        b = low + g * (high - low)
        fb = profit(b)
    else:
        high, b, fb = b, a, fa
        a = high - g * (high - low)
        fa = profit(a)
    print(f"golden section {k + 1}: between {low:.4f} and {high:.4f}")

# Newton: go to the top of the parabola that fits here
p = 2.5
for k in range(4):
    p -= slope(p) / bend(p)
    print(f"Newton {k + 1}: {p:.10f}")

best = minimize_scalar(lambda p: -profit(p), bounds=(1, 6), method="bounded")
print(f"library: price {best.x:.4f}, profit {-best.fun:.2f}, "
      f"values computed {best.nfev}")

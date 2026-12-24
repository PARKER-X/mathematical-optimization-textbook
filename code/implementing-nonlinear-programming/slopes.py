import math


class Dual:
    """A number that carries its slope along."""

    def __init__(self, value, slope=0.0):
        self.value, self.slope = value, slope

    def __add__(self, other):
        other = other if isinstance(other, Dual) else Dual(other)
        return Dual(self.value + other.value, self.slope + other.slope)

    def __mul__(self, other):
        other = other if isinstance(other, Dual) else Dual(other)
        return Dual(self.value * other.value,
                    self.slope * other.value + self.value * other.slope)

    __radd__, __rmul__ = __add__, __mul__


def cos(x):
    if isinstance(x, Dual):
        return Dual(math.cos(x.value), -math.sin(x.value) * x.slope)
    return math.cos(x)


def f(x):
    return 0.12 * x * x + 1.1 * cos(1.6 * x) + 0.15 * x + 1.5


def by_hand(x):
    return 0.24 * x - 1.76 * math.sin(1.6 * x) + 0.15


true = by_hand(1.0)
print("by hand   ", true)
print("dual      ", f(Dual(1.0, 1.0)).slope)
print("step       error, one side   error, both sides")
for k in range(1, 14, 2):
    h = 10.0 ** -k
    one = (f(1 + h) - f(1)) / h
    both = (f(1 + h) - f(1 - h)) / (2 * h)
    print(f"1e-{k:02}      {abs(one - true):12.0e} {abs(both - true):19.0e}")

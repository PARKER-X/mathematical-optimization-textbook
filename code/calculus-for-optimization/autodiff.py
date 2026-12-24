import math


class Number:
    """A value that remembers how it was computed."""

    def __init__(self, value, parents=()):
        self.value = value
        self.parents = parents  # pairs (number, slope of self by it)
        self.slope = 0.0        # slope of the result by self

    def __add__(self, other):
        other = other if isinstance(other, Number) else Number(other)
        return Number(self.value + other.value, [(self, 1), (other, 1)])

    def __mul__(self, other):
        other = other if isinstance(other, Number) else Number(other)
        return Number(self.value * other.value,
                      [(self, other.value), (other, self.value)])

    def __pow__(self, n):
        return Number(self.value**n, [(self, n * self.value ** (n - 1))])

    def __rtruediv__(self, top):
        return self**-1 * top

    __radd__, __rmul__ = __add__, __mul__


def log(x):
    return Number(math.log(x.value), [(x, 1 / x.value)])


def gradient(f, *point):
    inputs = [Number(v) for v in point]
    order, seen = [], set()

    def visit(node):  # every number after all that it depends on
        if id(node) not in seen:
            seen.add(id(node))
            for parent, _ in node.parents:
                visit(parent)
            order.append(node)

    result = f(*inputs)
    visit(result)
    result.slope = 1.0
    for node in reversed(order):  # from the result back to the inputs
        for parent, slope in node.parents:
            parent.slope += node.slope * slope  # the chain rule
    return result.value, [x.slope for x in inputs]


def steel(x, y):
    return x * y + 64 / x + 64 / y


if __name__ == "__main__":
    print(gradient(steel, 2.0, 4.0))
    print(gradient(steel, 4.0, 4.0))
    print(gradient(lambda x: log(x**2 + 1) * x, 1.0))

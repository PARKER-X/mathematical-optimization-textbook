from fractions import Fraction as F
from itertools import combinations

# The dual limits of the workshop, each as  row y >= number.
# The last two say that prices are not negative.
rows, numbers = [(2, 1), (1, 2), (1, 0), (0, 1)], [40, 50, 0, 0]

# A corner is where two of them hold as equations and none is broken
corners = set()
for (p, q), (r, s) in zip(combinations(rows, 2), combinations(numbers, 2)):
    det = p[0] * q[1] - p[1] * q[0]
    if det:
        y = (F(r * q[1] - s * p[1], det), F(s * p[0] - r * q[0], det))
        slack = [p * y[0] + q * y[1] - n for (p, q), n in zip(rows, numbers)]
        if min(slack) >= 0:
            corners.add(y)
print("price lists:", ", ".join(f"({y[0]}, {y[1]})" for y in sorted(corners)))


def best_profit(machining, assembly):
    """The lowest bill is the best profit."""
    return min(machining * y[0] + assembly * y[1] for y in corners)


print("\nassembly hours   best profit   one hour more   one hour less")
for hours in (0, 25, 50, 80, 150, 199, 200, 201, 230):
    here = best_profit(100, hours)
    more = best_profit(100, hours + 1) - here
    less = here - best_profit(100, hours - 1) if hours else "no plan"
    print(f"{hours:14} {str(here):>13} {str(more):>15} {str(less):>15}")

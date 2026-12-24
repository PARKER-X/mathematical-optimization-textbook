from itertools import product

NAMES = "ABC"


def limits_for(rule):
    """One limit for each row that the rule forbids."""
    for row in product((0, 1), repeat=len(NAMES)):
        if not rule(*row):
            # At least one of the variables must differ from this row.
            terms = [f"(1 - {name})" if value else name
                     for name, value in zip(NAMES, row)]
            yield row, " + ".join(terms) + " >= 1"


def same_as(rule, limits):
    """Does a shorter list of limits allow exactly the same rows?"""
    return all(rule(*row) == all(limit(*row) for limit in limits)
               for row in product((0, 1), repeat=len(NAMES)))


def beach_rule(a, b, c):
    """If A or B is opened, C must be opened."""
    return c == 1 or (a == 0 and b == 0)


for row, limit in limits_for(beach_rule):
    print("forbidden", row, "->", limit)

print("A <= C and B <= C:",
      same_as(beach_rule, [lambda a, b, c: a <= c, lambda a, b, c: b <= c]))
print("A + B <= 2C:", same_as(beach_rule, [lambda a, b, c: a + b <= 2 * c]))
print("A + B <= C:", same_as(beach_rule, [lambda a, b, c: a + b <= c]))

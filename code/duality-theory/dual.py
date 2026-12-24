"""Write the dual of any linear program.

The question for each multiplier is: which way may it point?
"""

FLIP = {"<=": ">=", ">=": "<=", "=": "="}


def dual(goal, c, A, relations, b, signs):
    """`relations` and `signs` hold "<=", ">=" or "=".

    The sign "=" means that a variable may be anything.
    """
    # In a maximization we look for a ceiling, so a limit <= may be used
    # with a multiplier >= 0
    natural = "<=" if goal == "max" else ">="
    price_signs = [
        "=" if r == "=" else ">=" if r == natural else "<=" for r in relations
    ]
    # At these prices, a variable >= 0 must cost at least what it brings.
    # For a floor: at most what it costs
    limits = [s if goal == "max" else FLIP[s] for s in signs]
    transposed = [list(column) for column in zip(*A)]
    goal = "min" if goal == "max" else "max"
    return goal, b, transposed, limits, c, price_signs


def show(goal, c, A, relations, b, signs, letter):
    def total(factors):
        terms = [f"{v:+g}{letter}{j}".replace("+1" + letter, "+" + letter)
                 .replace("-1" + letter, "-" + letter)
                 for j, v in enumerate(factors, 1) if v]
        return " ".join(terms).removeprefix("+")

    print(goal, total(c))
    for row, relation, limit in zip(A, relations, b):
        print("  ", total(row), relation, limit)
    parts = [f"{letter}{j} " + ("free" if s == "=" else f"{s} 0")
             for j, s in enumerate(signs, 1)]
    print("  ", ", ".join(parts))


workshop = (
    "max", [40, 50], [[2, 1], [1, 2]], ["<=", "<="], [100, 80], [">=", ">="]
)
mixed = ("min", [2, 3], [[1, 1], [2, -1]], [">=", "="], [4, 1], [">=", "="])

for problem in (workshop, mixed):
    show(*problem, letter="x")
    print("has the dual")
    show(*dual(*problem), letter="y")
    print("and the dual of that is the problem itself:",
          dual(*dual(*problem)) == problem)
    print()

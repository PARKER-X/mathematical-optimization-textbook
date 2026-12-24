"""Check what a solver claims, without solving anything.

The problem is: maximize c·x subject to A x <= b and x >= 0.
Fractions keep the checks exact.
"""

from fractions import Fraction


def dot(u, v):
    return sum(Fraction(p) * Fraction(q) for p, q in zip(u, v, strict=True))


def columns(A):
    return list(zip(*A))


def check_optimal(c, A, b, plan, prices):
    """Why the two do not prove each other optimal, or None if they do."""
    if min(plan) < 0 or min(prices) < 0:
        return "an amount or a price is negative"
    for i, (row, limit) in enumerate(zip(A, b)):
        if dot(row, plan) > limit:
            used = dot(row, plan)
            return f"the plan uses {used} of limit {i + 1}, which is {limit}"
    for j, (column, profit) in enumerate(zip(columns(A), c)):
        if dot(column, prices) < profit:
            cost = dot(column, prices)
            return (f"product {j + 1} costs {cost} at these prices "
                    f"and brings {profit}")
    gap = dot(b, prices) - dot(c, plan)
    if gap:
        return (f"the plan reaches {dot(c, plan)}, "
                f"the prices only prove {dot(b, prices)}")
    return None


def check_infeasible(A, b, multipliers):
    """Why this does not prove that no plan exists, or None if it does."""
    if min(multipliers) < 0:
        return "a multiplier is negative, which would turn a limit around"
    if min(dot(column, multipliers) for column in columns(A)) < 0:
        return "the sum can still be satisfied with much of one product"
    if dot(b, multipliers) >= 0:
        return "the sum of the limits says nothing impossible"
    return None


if __name__ == "__main__":
    c, A, b = [40, 50], [[2, 1], [1, 2]], [100, 80]
    for plan, prices in [
        ((40, 20), (10, 20)), ((30, 25), (10, 20)),
        ((40, 20), (0, 25)), ((50, 20), (10, 20)),
    ]:
        reason = check_optimal(c, A, b, plan, prices)
        print("plan", plan, "prices", prices)
        print("  ->", reason or "both are optimal")

    # The order: at least 30 valves and 30 pumps, written with <=
    A, b = A + [[-1, 0], [0, -1]], b + [-30, -30]
    for multipliers in [(0, 1, 1, 2), (1, 0, 2, 1)]:
        reason = check_infeasible(A, b, multipliers)
        print("multipliers", multipliers, "->", reason or "no plan exists")

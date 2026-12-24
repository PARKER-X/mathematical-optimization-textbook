"""Check a plan against a linear program, without any solver."""

APEX = {
    "names": ["valves", "pumps"],
    "profit": [40, 50],
    "limits": [
        ("machining hours", [2, 1], "<=", 100),
        ("assembly hours", [1, 2], "<=", 80),
    ],
}


def total(numbers, plan):
    return sum(number * amount for number, amount in zip(numbers, plan))


def check(problem, plan, tolerance=1e-6):
    """The value of the plan, and what is left or missing at each limit."""
    if len(plan) != len(problem["names"]):
        raise ValueError("the plan needs one amount for each product")
    allowed = min(plan) >= -tolerance
    left = {}
    for name, row, relation, bound in problem["limits"]:
        used = total(row, plan)
        left[name] = used - bound if relation == ">=" else bound - used
        if relation == "=":
            allowed = allowed and abs(left[name]) <= tolerance
        else:
            allowed = allowed and left[name] >= -tolerance
    return allowed, total(problem["profit"], plan), left


if __name__ == "__main__":
    for plan in [(50, 0), (0, 40), (30, 15), (45, 20), (40, 20)]:
        allowed, profit, left = check(APEX, plan)
        word = "allowed    " if allowed else "NOT allowed"
        print(f"{plan!s:9} {word} profit {profit:4}  left {left}")

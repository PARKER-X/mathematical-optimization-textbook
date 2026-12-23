"""Does the plan keep to the order? Uses the order and the plan, and nothing from the solver."""


def problems(order, answer, tolerance=1e-6):
    found = []

    def at_most(what, value, limit):
        if not value <= limit + tolerance * max(1, abs(limit)):
            found.append(f"{what} is {value:g}, over the limit of {limit:g}")

    plan = answer["plan"]
    if plan.keys() != order["products"].keys():
        return ["the plan does not name the products of the order"]
    for machine, hours in order["available_hours"].items():
        used = sum(p["hours"].get(machine, 0) * plan[name] for name, p in order["products"].items())
        at_most(f"{machine} hours", used, hours)
    for name, product in order["products"].items():
        at_most(f"at least {product.get('at_least', 0):g} of {name}: shortfall", product.get("at_least", 0) - plan[name], 0)
        if product.get("at_most") is not None:
            at_most(name, plan[name], product["at_most"])
        if order.get("whole_units"):
            at_most(f"{name}: distance from a whole number", abs(plan[name] - round(plan[name])), 0)
    profit = sum(p["profit"] * plan[name] for name, p in order["products"].items())
    at_most("difference between stated and recomputed profit", abs(profit - answer["profit"]) / max(1, abs(profit)), 0)
    return found


if __name__ == "__main__":
    from apex import APEX

    print("40 valves, 20 pumps:", problems(APEX, {"plan": {"valve": 40, "pump": 20}, "profit": 2600}))
    print("60 valves, no pumps:", problems(APEX, {"plan": {"valve": 60, "pump": 0}, "profit": 2400}))

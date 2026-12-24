"""When no plan exists: what is missing, and what does each way out cost?"""
import pulp


def ways_out(order, hour_costs, piece_costs):
    """Three repairs: buy hours, deliver less, or whatever mixture is cheapest."""
    for name, hours_may, pieces_may in (("buy hours", 1, 0), ("deliver less", 0, 1), ("the cheapest mixture", 1, 1)):
        model = pulp.LpProblem("repair", pulp.LpMinimize)
        make = {p: pulp.LpVariable(f"make_{p}", 0) for p in order["products"]}
        more = {m: pulp.LpVariable(f"more_{m}", 0, None if hours_may else 0) for m in order["available_hours"]}
        less = {p: pulp.LpVariable(f"less_{p}", 0, None if pieces_may else 0) for p in make}
        model += (pulp.lpSum(hour_costs[m] * more[m] for m in more)
                  + pulp.lpSum(piece_costs[p] * less[p] for p in less))
        for m, hours in order["available_hours"].items():
            model += pulp.lpSum(p["hours"][m] * make[n] for n, p in order["products"].items()) <= hours + more[m]
        for n, p in order["products"].items():
            model += make[n] >= p["at_least"] - less[n]
        model.solve(pulp.PULP_CBC_CMD(msg=False))
        if model.status == pulp.LpStatusOptimal:
            steps = [f"{v.value():g} more hours of {m}" for m, v in more.items() if v.value() > 1e-6]
            steps += [f"{v.value():g} {p}s fewer" for p, v in less.items() if v.value() > 1e-6]
            yield name, round(model.objective.value(), 2), steps


if __name__ == "__main__":
    order = {
        "available_hours": {"machining": 50, "assembly": 40},
        "products": {"valve": {"at_least": 20, "hours": {"machining": 2, "assembly": 1}},
                     "pump": {"at_least": 20, "hours": {"machining": 1, "assembly": 2}}},
    }
    for name, cost, steps in ways_out(order, {"machining": 18, "assembly": 30}, {"valve": 40, "pump": 90}):
        print(f"{name}: {cost:g} USD. {', '.join(steps)}")

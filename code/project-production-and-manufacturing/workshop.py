import highspy

WEEK = {
    "hours": {"CNC": 120, "heat treatment": 90, "assembly": 100},
    "products": {
        "valves": {"margin": 40, "fee": 200, "least": 10, "most": 45, "piece": [2, 1, 1], "setup": [4, 1, 1]},
        "pumps": {"margin": 50, "fee": 150, "least": 10, "most": 40, "piece": [1, 1.5, 2], "setup": [3, 1, 1]},
        "manifolds": {"margin": 75, "fee": 450, "least": 5, "most": 25, "piece": [3, 2, 2.5], "setup": [6, 2, 2]},
    },
}


def best_plan(week, must_run=()):
    products = week["products"]
    h = highspy.Highs()
    h.silent()
    make = {p: h.addIntegral(name=f"make {p}") for p in products}
    run = {p: h.addBinary(name=f"run {p}") for p in products}

    for i, (machine, available) in enumerate(week["hours"].items()):
        used = sum(d["piece"][i] * make[p] + d["setup"][i] * run[p] for p, d in products.items())
        h.addConstr(used <= available, name=machine)
    for p, d in products.items():
        h.addConstr(make[p] <= d["most"] * run[p])
        h.addConstr(make[p] >= d["least"] * run[p])
    for p in must_run:
        h.addConstr(run[p] >= 1)

    h.setOptionValue("mip_rel_gap", 0.0)
    h.maximize(sum(d["margin"] * make[p] - d["fee"] * run[p] for p, d in products.items()))
    if h.getModelStatus() != highspy.HighsModelStatus.kOptimal:
        return None
    return {p: round(h.val(make[p])) for p in products}


def review(week, plan):
    """What a plan needs and brings. This is counted without the model, so it can find mistakes in it."""
    made = [(week["products"][p], n) for p, n in plan.items() if n > 0]
    used = {m: sum(d["piece"][i] * n + d["setup"][i] for d, n in made) for i, m in enumerate(week["hours"])}
    assert all(used[m] <= available for m, available in week["hours"].items())
    assert all(d["least"] <= n <= d["most"] for d, n in made)
    return sum(d["margin"] * n - d["fee"] for d, n in made), used


def with_hours(machine, hours):
    return {**WEEK, "hours": {**WEEK["hours"], machine: hours}}


plan = best_plan(WEEK)
money, used = review(WEEK, plan)
print(plan, f"leave {money:,} USD")
for machine, available in WEEK["hours"].items():
    print(f"  {machine:14} {used[machine]:5g} of {available} hours")

print("One question, one solve:")
for name, week, must_run in [
    ("160 CNC hours", with_hours("CNC", 160), ()),
    ("110 assembly hours", with_hours("assembly", 110), ()),
    ("72 CNC hours", with_hours("CNC", 72), ()),
    ("manifolds promised", WEEK, ("manifolds",)),
]:
    answer = best_plan(week, must_run)
    new, _ = review(week, answer)
    print(f"  {name:19} {str(list(answer.values())):12} {new:5,} USD ({new - money:+,})")

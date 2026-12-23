import highspy
import numpy as np

SITES = ["North", "South", "Central"]
QUARTER = {
    "lease": np.array([50_000, 42_000, 48_000]),
    "room": np.array([1200, 1000, 1100]),
    "demand": np.array([400, 550, 350, 450]),
    "freight": np.array([[40, 60, 90, 70], [80, 50, 30, 60], [50, 40, 50, 40]]),
}


def best_network(data, whole=True, tight=True, rent=None):
    lease, room, demand, freight = (data[name] for name in ("lease", "room", "demand", "freight"))
    sites, customers = range(len(lease)), range(len(demand))
    h = highspy.Highs()
    h.silent()
    rented = [h.addVariable(ub=1) for _ in sites]
    if whole:
        h.setInteger(rented)
        h.setOptionValue("mip_rel_gap", 0.0)
    ship = [[h.addVariable() for _ in customers] for _ in sites]

    for j in customers:
        h.addConstr(sum(ship[i][j] for i in sites) == float(demand[j]))
    for i in sites:
        h.addConstr(sum(ship[i]) <= int(room[i]) * rented[i])
        if tight:
            for j in customers:
                h.addConstr(ship[i][j] <= float(demand[j]) * rented[i])
        if rent is not None:
            h.addConstr(rented[i] == int(i in rent))

    h.minimize(
        sum(int(lease[i]) * rented[i] for i in sites)
        + sum(float(freight[i][j]) * ship[i][j] for i in sites for j in customers)
    )
    if h.getModelStatus() != highspy.HighsModelStatus.kOptimal:
        return None
    info = h.getInfo()
    pallets = np.array([[h.val(x) for x in row] for row in ship]).round(6)
    return info.objective_function_value, np.array([h.val(r) for r in rented]), pallets, info.mip_node_count


def report(data):
    cost, rented, pallets, _ = best_network(data)
    assert np.allclose(pallets.sum(axis=0), data["demand"])
    assert (pallets.sum(axis=1) <= data["room"] * rented.round() + 1e-6).all()
    names = " + ".join(name for name, on in zip(SITES, rented) if on > 0.5)
    print(f"{names}: {cost:,.0f} USD")
    return pallets


if __name__ == "__main__":
    pallets = report(QUARTER)
    print("pallets from each site to each customer:")
    print(pallets.astype(int))
    print("each choice of sites:")
    for rent in [(1, 2), (0, 2), (0, 1), (0, 1, 2), (0,)]:
        answer = best_network(QUARTER, rent=rent)
        print(f"  {' + '.join(SITES[i] for i in rent):24}", f"{answer[0]:,.0f} USD" if answer else "not enough room")
    print("lower bounds without whole numbers:")
    print(f"  {best_network(QUARTER, whole=False, tight=False)[0]:,.0f} USD from the model as it stands")
    print(f"  {best_network(QUARTER, whole=False)[0]:,.0f} USD with a line for each site and customer")
    for growth in (1.2, 1.3, 1.4):
        print(f"{growth - 1:.0%} more demand", end=": ")
        report({**QUARTER, "demand": QUARTER["demand"] * growth})

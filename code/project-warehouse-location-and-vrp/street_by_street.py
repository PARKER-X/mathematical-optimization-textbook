import highspy

from five_shops import CRATES, PLACES, ROOM, VANS

SHOPS = list(CRATES)
STREETS = [(a, b) for a in PLACES for b in PLACES if a != b]


def cost(a, b):
    (x1, y1), (x2, y2) = PLACES[a], PLACES[b]
    return 2 * (abs(x2 - x1) + abs(y2 - y1)) + (60 if a == "depot" else 0)


def solve(count_crates, whole=True):
    h = highspy.Highs()
    h.silent()
    drive = {street: h.addVariable(ub=1) for street in STREETS}
    if whole:
        h.setInteger(list(drive.values()))

    for shop in SHOPS:
        h.addConstr(sum(drive[a, b] for a, b in STREETS if b == shop) == 1)
        h.addConstr(sum(drive[a, b] for a, b in STREETS if a == shop) == 1)
    leave = sum(drive["depot", shop] for shop in SHOPS)
    h.addConstr(leave == sum(drive[shop, "depot"] for shop in SHOPS))
    h.addConstr(leave <= VANS)

    if count_crates:
        # Crates delivered so far on the tour, including this shop
        load = {shop: h.addVariable(lb=CRATES[shop], ub=ROOM) for shop in SHOPS}
        for a, b in STREETS:
            if "depot" not in (a, b):
                h.addConstr(load[b] >= load[a] + CRATES[b] - ROOM * (1 - drive[a, b]))

    h.minimize(sum(cost(a, b) * drive[a, b] for a, b in STREETS))
    return h.getInfo().objective_function_value, sorted(s for s in STREETS if h.val(drive[s]) > 0.5)


def follow(streets):
    """Joins the streets to round trips"""
    after = [s for s in streets if s[0] == "depot"] + [s for s in streets if s[0] != "depot"]
    trips = []
    while after:
        start, here = after.pop(0)
        trip = [start, here]
        while here != start:
            step = next(s for s in after if s[0] == here)
            after.remove(step)
            here = step[1]
            trip.append(here)
        trips.append(" ".join(trip))
    return trips


for count in (False, True):
    value, streets = solve(count)
    print(f"{'with' if count else 'without'} counting crates: {value:.0f} USD")
    for trip in follow(streets):
        print("  ", trip)
print(f"without whole numbers: {solve(True, whole=False)[0]:.1f} USD")

import numpy as np
from ortools.constraint_solver import pywrapcp, routing_enums_pb2

ROOM, VAN, PER_KM = 20, 60, 2
rng = np.random.default_rng(7)
places = np.vstack([[0, 0], rng.integers(-15, 16, (40, 2))])
crates = np.array([0, *rng.integers(1, 7, 40)])
km = np.abs(places[:, None] - places[None]).sum(axis=2)


def cost(tours):
    return sum(VAN + PER_KM * sum(int(km[a, b]) for a, b in zip([0, *t], [*t, 0])) for t in tours)


def nearest_first():
    left, tours = set(range(1, 41)), []
    while left:
        tour, room, here = [], ROOM, 0
        while fitting := [s for s in left if crates[s] <= room]:
            here = min(fitting, key=lambda s: (km[here, s], s))
            tour.append(here)
            left.remove(here)
            room -= crates[here]
        tours.append(tour)
    return tours


def savings():
    """Clarke and Wright: begin with one van per shop and join two tours where that saves most."""
    tour_of = {s: [s] for s in range(1, 41)}
    pairs = [(int(km[a, 0] + km[0, b] - km[a, b]), a, b) for a in tour_of for b in tour_of if a < b]
    for _, a, b in sorted(pairs, key=lambda pair: (-pair[0], pair[1:])):
        one, two = tour_of[a], tour_of[b]
        if one is two or sum(crates[one + two]) > ROOM or a not in (one[0], one[-1]) or b not in (two[0], two[-1]):
            continue
        joined = (one if one[-1] == a else one[::-1]) + (two if two[0] == b else two[::-1])
        for shop in joined:
            tour_of[shop] = joined
    return list({id(tour): tour for tour in tour_of.values()}.values())


def with_ortools():
    manager = pywrapcp.RoutingIndexManager(41, 12, 0)
    routing = pywrapcp.RoutingModel(manager)
    distance = routing.RegisterTransitCallback(
        lambda i, j: PER_KM * int(km[manager.IndexToNode(i), manager.IndexToNode(j)])
    )
    routing.SetArcCostEvaluatorOfAllVehicles(distance)
    routing.SetFixedCostOfAllVehicles(VAN)
    load = routing.RegisterUnaryTransitCallback(lambda i: int(crates[manager.IndexToNode(i)]))
    routing.AddDimension(load, 0, ROOM, True, "crates")

    search = pywrapcp.DefaultRoutingSearchParameters()
    search.first_solution_strategy = routing_enums_pb2.FirstSolutionStrategy.SAVINGS
    search.local_search_metaheuristic = routing_enums_pb2.LocalSearchMetaheuristic.GUIDED_LOCAL_SEARCH
    search.solution_limit = 600
    search.time_limit.seconds = 30
    answer = routing.SolveWithParameters(search)

    tours = []
    for van in range(12):
        index, tour = answer.Value(routing.NextVar(routing.Start(van))), []
        while not routing.IsEnd(index):
            tour.append(manager.IndexToNode(index))
            index = answer.Value(routing.NextVar(index))
        if tour:
            tours.append(tour)
    return tours


print(f"40 shops, {crates.sum()} crates, at least {-(-crates.sum() // ROOM)} vans")
for name, method in [("nearest shop first", nearest_first), ("savings", savings), ("OR-Tools", with_ortools)]:
    tours = method()
    assert sorted(sum(tours, [])) == list(range(1, 41)) and all(crates[t].sum() <= ROOM for t in tours)
    print(f"{name:18} {len(tours)} vans, {cost(tours):,} USD")

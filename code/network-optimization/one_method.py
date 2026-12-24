INF = float("inf")


def cheapest_flow(arcs, supply):
    """Send all supply along the cheapest route that is left, again and again.
    arcs: (from, to, cost, capacity). supply: positive = has, negative = needs.
    """
    flow, left = [0] * len(arcs), dict(supply)
    while any(amount > 0 for amount in left.values()):
        far = {v: 0 if left.get(v, 0) > 0 else INF
               for a in arcs for v in a[:2]}
        came = {}
        changed = True
        while changed:  # Bellman-Ford: improve until nothing changes
            changed = False
            for i, (u, v, cost, most) in enumerate(arcs):
                if flow[i] < most and far[u] + cost < far[v]:
                    far[v], came[v], changed = far[u] + cost, (i, 1), True
                if flow[i] > 0 and far[v] - cost < far[u]:  # take flow back
                    far[u], came[u], changed = far[v] - cost, (i, -1), True
        ends = [v for v in left if left[v] < 0 and far[v] < INF]
        if not ends:
            break
        node = end = min(ends, key=far.get)
        route, room = [], -left[end]
        while node in came:
            i, way = came[node]
            route.append((i, way))
            room = min(room, arcs[i][3] - flow[i] if way > 0 else flow[i])
            node = arcs[i][0] if way > 0 else arcs[i][1]
        room = min(room, left[node])
        for i, way in route:
            flow[i] += way * room
        left[node] -= room
        left[end] += room
    return flow, sum(f * a[2] for f, a in zip(flow, arcs))


roads = [("S", "A", 4, 1), ("S", "B", 2, 1), ("B", "A", 1, 1),
         ("B", "C", 5, 1), ("A", "C", 3, 1), ("A", "T", 8, 1),
         ("C", "T", 2, 1)]
flow, cost = cheapest_flow(roads, {"S": 1, "T": -1})
print("shortest route:", cost, [a[0] + a[1] for a, f in zip(roads, flow) if f])

pipes = [("S", "A", 0, 6), ("S", "B", 0, 8), ("A", "B", 0, 6),
         ("A", "T", 0, 6), ("B", "T", 0, 8)]
flow, _ = cheapest_flow(pipes, {"S": 99, "T": -99})
print("most water:", flow[3] + flow[4])

HAS, NEEDS = [7, 9, 18], [5, 8, 7, 14]
PRICE = [[19, 30, 50, 10], [70, 30, 40, 60], [40, 8, 70, 20]]
lanes = [(f"f{i}", f"w{j}", PRICE[i][j], INF)
         for i in range(3) for j in range(4)]
flow, cost = cheapest_flow(lanes, {f"f{i}": h for i, h in enumerate(HAS)}
                           | {f"w{j}": -n for j, n in enumerate(NEEDS)})
print("factories to stores:", cost, [flow[4 * i:4 * i + 4] for i in range(3)])

WORK = [[8, 4, 2, 6], [0, 9, 5, 5], [3, 8, 9, 2], [4, 3, 1, 0]]
pairs = [(f"p{i}", f"j{j}", WORK[i][j], 1) for i in range(4) for j in range(4)]
flow, cost = cheapest_flow(pairs, {f"p{i}": 1 for i in range(4)}
                           | {f"j{j}": -1 for j in range(4)})
print("people to jobs:", cost)

mixed = [("S", "A", 2, 6), ("S", "B", 4, 8), ("A", "B", 1, 3),
         ("A", "T", 5, 4), ("B", "T", 3, 7)]
print("cost and capacity:", *cheapest_flow(mixed, {"S": 10, "T": -10}))

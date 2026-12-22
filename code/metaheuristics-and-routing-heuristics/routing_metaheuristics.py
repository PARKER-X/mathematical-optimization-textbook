import math
import random

def route_cost(route, dist):
    return sum(dist[route[i]][route[i + 1]] for i in range(len(route) - 1))

def two_opt(route, dist):
    """Best-improvement 2-Opt local search uncrossing a single tour."""
    best = route[:]
    improved = True
    while improved:
        improved = False
        for i in range(1, len(best) - 2):
            for j in range(i + 1, len(best) - 1):
                a, b = best[i - 1], best[i]
                c, d = best[j], best[j + 1]
                delta = (dist[a][c] + dist[b][d]) - (dist[a][b] + dist[c][d])
                if delta < -1e-9:
                    best[i : j + 1] = reversed(best[i : j + 1])
                    improved = True
    return best

def clarke_wright_cvrp(dist, demands, capacity):
    """Parallel Clarke-Wright Savings algorithm for Capacitated VRP."""
    n = len(demands) - 1  # node 0 is depot
    routes = {i: [0, i, 0] for i in range(1, n + 1)}
    route_load = {i: demands[i] for i in range(1, n + 1)}
    node_route = {i: i for i in range(1, n + 1)}

    savings = sorted(
        ((dist[0][i] + dist[0][j] - dist[i][j], i, j) for i in range(1, n + 1) for j in range(i + 1, n + 1)),
        reverse=True,
    )
    for s_val, i, j in savings:
        if s_val <= 0:
            break
        ri, rj = node_route[i], node_route[j]
        if ri == rj or route_load[ri] + route_load[rj] > capacity:
            continue
        r_i, r_j = routes[ri], routes[rj]
        i_front, i_back = (r_i[1] == i), (r_i[-2] == i)
        j_front, j_back = (r_j[1] == j), (r_j[-2] == j)
        if not ((i_front or i_back) and (j_front or j_back)):
            continue
        seq_i = r_i[1:-1] if i_back else list(reversed(r_i[1:-1]))
        seq_j = r_j[1:-1] if j_front else list(reversed(r_j[1:-1]))
        routes[ri] = [0] + seq_i + seq_j + [0]
        route_load[ri] += route_load[rj]
        for node in seq_j:
            node_route[node] = ri
        del routes[rj], route_load[rj]
    return list(routes.values())

def simulated_annealing_tsp(init_tour, dist, t_start=10.0, alpha=0.95, iters=300, seed=42):
    """Simulated Annealing over random 2-Opt neighborhoods."""
    rng = random.Random(seed)
    curr = init_tour[:]
    curr_cost = route_cost(curr, dist)
    n = len(curr) - 1
    if n <= 2:
        return curr, route_cost(curr, dist)
    if n == 3:
        return curr, curr_cost
    best, best_cost = curr[:], curr_cost
    T = t_start
    for _ in range(iters):
        while True:
            i, j = sorted(rng.sample(range(1, n), 2))
            if not (i == 1 and j == n - 1):
                break
        cand = curr[:]
        cand[i : j + 1] = reversed(cand[i : j + 1])
        cand_cost = route_cost(cand, dist)
        delta = cand_cost - curr_cost
        if delta < 0 or rng.random() < math.exp(-delta / max(T, 1e-9)):
            curr, curr_cost = cand, cand_cost
            if curr_cost < best_cost:
                best, best_cost = curr[:], curr_cost
        T *= alpha
    return best, best_cost

D_tsp = [
    [0, 2, 3, 4, 5],
    [2, 0, 2, 3, 3],
    [3, 2, 0, 2, 4],
    [4, 3, 2, 0, 2],
    [5, 3, 4, 2, 0],
]
nn_tour = [0, 1, 2, 3, 4, 0]
print("NN Tour:", nn_tour, "Cost:", route_cost(nn_tour, D_tsp))
opt2 = two_opt(nn_tour, D_tsp)
print("2-Opt Tour:", opt2, "Cost:", route_cost(opt2, D_tsp))
sa_tour, sa_cost = simulated_annealing_tsp(nn_tour, D_tsp)
print("SA Tour:", sa_tour, "Cost:", sa_cost)

D_cw = [
    [0, 10, 12, 15, 11],
    [10, 0,  6, 14, 12],
    [12, 6,  0,  9, 13],
    [15, 14, 9,  0,  6],
    [11, 12, 13, 6,  0],
]
cw_routes = [two_opt(r, D_cw) for r in clarke_wright_cvrp(D_cw, [0, 4, 3, 5, 4], capacity=10)]
print("CW + 2-Opt Routes:", cw_routes, "Total Dist:", sum(route_cost(r, D_cw) for r in cw_routes))

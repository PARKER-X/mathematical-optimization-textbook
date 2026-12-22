import math

def wagner_whitin(demands, setup_cost, holding_cost):
    """Exact O(T^2) Wagner-Whitin DP for time-varying lot-sizing (constant unit cost c_k = c)."""
    T = len(demands)
    F = [0.0] + [float("inf")] * T
    prev = [0] * (T + 1)

    for t in range(1, T + 1):
        for k in range(1, t + 1):
            # Order in period k to cover periods k..t (1-indexed)
            hold = sum(
                holding_cost * (r - k) * demands[r - 1]
                for r in range(k + 1, t + 1)
            )
            cand = F[k - 1] + setup_cost + hold
            if cand < F[t]:
                F[t] = cand
                prev[t] = k - 1

    orders = [0.0] * T
    cur = T
    while cur > 0:
        start = prev[cur] + 1
        orders[start - 1] = sum(demands[start - 1 : cur])
        cur = prev[cur]
    return F[T], orders

def constrained_eoq(D, K, h, w, max_space):
    """Multi-item warehouse-constrained EOQ via Lagrangian bisection."""
    if max_space <= 0:
        raise ValueError("max_space must be positive.")

    def qty(lam):
        return [math.sqrt((2 * K[i] * D[i]) / (h[i] + 2 * lam * w[i])) for i in range(len(D))]

    if sum(w[i] * q for i, q in enumerate(qty(0.0))) <= max_space:
        return 0.0, qty(0.0)
    lo, hi = 0.0, 1.0
    while sum(w[i] * q for i, q in enumerate(qty(hi))) > max_space:
        hi *= 2.0
    for _ in range(60):
        mid = 0.5 * (lo + hi)
        if sum(w[i] * q for i, q in enumerate(qty(mid))) > max_space:
            lo = mid
        else:
            hi = mid
    return hi, qty(hi)

cost, plan = wagner_whitin([50, 80, 40, 120], setup_cost=200, holding_cost=2)
print("Wagner-Whitin Min Cost:", cost, "| Weekly Orders:", plan)
lam, q_opt = constrained_eoq([12000, 8000], [150, 100], [4, 5], [1.0, 1.5], max_space=1600)
print("Lagrangian lambda:", round(lam, 4), "| Constrained EOQs:", [round(v, 1) for v in q_opt])

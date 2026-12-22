def knapsack_01(weights, values, capacity):
    """Exact O(n*W) 0-1 Knapsack DP with optimal item backtracking."""
    n = len(weights)
    dp = [[0] * (capacity + 1) for _ in range(n + 1)]
    for i in range(1, n + 1):
        wi, vi = weights[i - 1], values[i - 1]
        for w in range(capacity + 1):
            dp[i][w] = dp[i - 1][w]
            if wi <= w:
                dp[i][w] = max(dp[i][w], vi + dp[i - 1][w - wi])

    chosen, rem = [], capacity
    for i in range(n, 0, -1):
        if dp[i][rem] != dp[i - 1][rem]:
            chosen.append(i)
            rem -= weights[i - 1]
    return dp[n][capacity], chosen[::-1], dp

def resource_allocation_dp(returns, budget):
    """Backward DP for discrete non-linear resource allocation across T projects."""
    T = len(returns)
    V = [[0] * (budget + 1) for _ in range(T + 1)]
    policy = [[0] * (budget + 1) for _ in range(T)]
    for t in range(T - 1, -1, -1):
        for s in range(budget + 1):
            best_x = max(range(s + 1), key=lambda x: returns[t][x] + V[t + 1][s - x])
            V[t][s] = returns[t][best_x] + V[t + 1][s - best_x]
            policy[t][s] = best_x
    alloc, rem = [], budget
    for t in range(T):
        x = policy[t][rem]
        alloc.append(x)
        rem -= x
    return V[0][budget], alloc

def equipment_replacement_dp(horizon, purchase_cost, maint_cost, salvage, max_age, init_age):
    """Backward DP for finite-horizon keep-vs-replace asset management."""
    F = [{} for _ in range(horizon + 2)]
    action = [{} for _ in range(horizon + 1)]
    for a in range(1, max_age + 1):
        F[horizon + 1][a] = -salvage[a]

    for t in range(horizon, 0, -1):
        ages = [init_age] if t == 1 else range(1, max_age + 1)
        for a in ages:
            replace_cost = purchase_cost - salvage[a] + maint_cost[0] + F[t + 1][1]
            if a < max_age:
                keep_cost = maint_cost[a] + F[t + 1][a + 1]
                if keep_cost <= replace_cost:
                    F[t][a], action[t][a] = keep_cost, "Keep"
                else:
                    F[t][a], action[t][a] = replace_cost, "Replace"
            else:
                F[t][a], action[t][a] = replace_cost, "Replace"

    plan, age = [], init_age
    for t in range(1, horizon + 1):
        act = action[t][age]
        plan.append((t, age, act))
        age = 1 if act == "Replace" else age + 1
    return F[1][init_age], plan

val, items_picked, _ = knapsack_01([1, 3, 4, 5], [1, 4, 5, 7], capacity=7)
print("0-1 Knapsack Opt Value:", val, "| Items (1-indexed):", items_picked)

ret, alloc = resource_allocation_dp([[0, 2, 5, 6, 7], [0, 3, 4, 6, 8], [0, 1, 4, 7, 8]], budget=4)
print("Resource Allocation Max Return:", ret, "| Allocation:", alloc)

net_cost, eq_plan = equipment_replacement_dp(
    horizon=4, purchase_cost=100, maint_cost={0: 15, 1: 25, 2: 45},
    salvage={1: 60, 2: 35, 3: 15}, max_age=3, init_age=1
)
print("Equipment Replacement Min Net Cost:", net_cost, "| Schedule:", eq_plan)

import highspy
import numpy as np

N, MACHINES = 30, 6
rng = np.random.default_rng(1)
piece = rng.uniform(0.5, 3, (MACHINES, N)).round(1)
setup = rng.integers(1, 7, (MACHINES, N))
margin = (piece.sum(axis=0) * rng.uniform(6, 12, N)).round()
most = rng.integers(20, 61, N)
least = most // 4
fee = (margin * most * rng.uniform(0.1, 0.45, N)).round(-1)
hours = (0.4 * piece @ most).round()


def solve(big, whole):
    h = highspy.Highs()
    h.silent()
    make = [h.addVariable(ub=int(most[p])) for p in range(N)]
    run = [h.addVariable(ub=1) for _ in range(N)]
    if whole:
        h.setOptionValue("mip_rel_gap", 0.0)
        h.setInteger(make + run)
    for m in range(MACHINES):
        h.addConstr(sum(piece[m, p] * make[p] + int(setup[m, p]) * run[p] for p in range(N)) <= hours[m])
    for p in range(N):
        h.addConstr(make[p] <= int(big[p]) * run[p])
        h.addConstr(make[p] >= int(least[p]) * run[p])
    h.maximize(sum(margin[p] * make[p] - fee[p] * run[p] for p in range(N)))
    info = h.getInfo()
    return info.objective_function_value, info.mip_node_count, sum(h.val(r) > 0.5 for r in run)


money, nodes, running = solve(most, whole=True)
print(f"{2**N:,} ways to choose among {N} products")
print(f"best plan: {running} products run and leave {money:,.0f} USD, found after {nodes} nodes")
for name, big in [("what sales can sell", most), ("100,000 for every product", np.full(N, 100_000))]:
    bound, _, _ = solve(big, whole=False)
    print(f"  bound with {name}: {bound:,.0f} USD, {bound / money - 1:.1%} above the best plan")
print("nodes if the solver is given 100,000:", solve(np.full(N, 100_000), whole=True)[1])

import highspy
import numpy as np


def route(cables, customers):
    """cables: {(from, to): (carries, cost)}, customers: [(from, to, amount)]. Returns cost and price of each cable."""
    h = highspy.Highs()
    h.silent()
    flow = {(k, c): h.addVariable() for k in range(len(customers)) for c in cables}
    places = sorted({place for cable in cables for place in cable})
    limits = {c: h.addConstr(sum(flow[k, c] for k in range(len(customers))) <= carries) for c, (carries, _) in cables.items()}
    for k, (start, end, amount) in enumerate(customers):
        for place in places:
            out = sum(flow[k, c] for c in cables if c[0] == place)
            into = sum(flow[k, c] for c in cables if c[1] == place)
            h.addConstr(out - into == amount * ((place == start) - (place == end)))
    h.minimize(sum(cost * flow[k, c] for c, (_, cost) in cables.items() for k in range(len(customers))))
    if h.getModelStatus() != highspy.HighsModelStatus.kOptimal:
        return None, {}
    duals = h.getSolution().row_dual
    return h.getInfo().objective_function_value, {c: -duals[row.index] for c, row in limits.items()}


CABLES = {("S", "A"): (8, 2), ("S", "B"): (8, 5), ("A", "T"): (9, 2), ("A", "B"): (3, 2), ("B", "T"): (8, 3)}
CUSTOMERS = [("S", "T", 8), ("A", "T", 6)]

if __name__ == "__main__":
    cost, prices = route(CABLES, CUSTOMERS)
    print(f"{cost:.0f} USD. One more gigabit would save:", {"".join(c): round(p) for c, p in prices.items() if p > 1e-6})
    for broken in CABLES:
        cost, _ = route({c: v for c, v in CABLES.items() if c != broken}, CUSTOMERS)
        print(f"without {''.join(broken)}: {'not everything arrives' if cost is None else f'{cost:.0f} USD'}")

    # A larger network: 25 places, each joined to its 4 nearest, and 40 customers
    rng = np.random.default_rng(3)
    at = rng.uniform(0, 100, (25, 2))
    away = np.linalg.norm(at[:, None] - at[None], axis=2)
    large = {}
    for i in range(25):
        for j in map(int, np.argsort(away[i])[1:5]):
            large[i, j] = large[j, i] = (12, round(float(away[i, j])))
    customers = [(*map(int, rng.choice(25, 2, replace=False)), int(rng.integers(2, 9))) for _ in range(40)]
    cost, prices = route(large, customers)
    alone, _ = route({c: (1000, w) for c, (_, w) in large.items()}, customers)
    full = sorted((c for c in prices if prices[c] > 1e-6), key=prices.get, reverse=True)
    print(f"{len(large)} cables, {len(customers)} customers, {len(large) * len(customers):,} amounts")
    print(f"cost {cost:,.0f}, or {alone:,.0f} if no cable were ever full")
    print(f"{len(full)} cables have a price. The highest is {prices[full[0]]:.0f}, for the one from {full[0][0]} to {full[0][1]}")

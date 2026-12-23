import highspy


def run(load, price, peak_price, size=4, power=4, kept=1.0, one_way=False):
    hours = range(len(load))
    h = highspy.Highs()
    h.silent()
    grid = [h.addVariable() for _ in hours]
    charge = [h.addVariable(ub=power) for _ in hours]
    deliver = [h.addVariable(ub=power) for _ in hours]
    stored = [h.addVariable(ub=size) for _ in hours]
    peak = h.addVariable()
    for t in hours:
        h.addConstr(grid[t] + deliver[t] - charge[t] == load[t])
        h.addConstr(stored[t] - (stored[t - 1] if t > 0 else 0) - kept * charge[t] + deliver[t] == 0)
        h.addConstr(grid[t] <= peak)
        if one_way:
            charges = h.addBinary()
            h.addConstr(charge[t] <= power * charges)
            h.addConstr(deliver[t] <= power * (1 - charges))
    h.minimize(sum(price[t] * grid[t] for t in hours) + peak_price * peak)
    values = {name: [round(h.val(v), 2) + 0 for v in row] for name, row in [("grid", grid), ("charge", charge), ("deliver", deliver)]}
    return h.getInfo().objective_function_value, values


LOAD, PRICE = [4, 8, 12, 4], [40, 60, 120, 50]
cost, plan = run(LOAD, PRICE, 100)
print(f"{cost:,.0f} USD, from the grid {plan['grid']}")

print("a Sunday with too much wind, a battery that keeps 90%, no peak charge:")
sunday = [40, -30, -20, 50]
for one_way in (False, True):
    cost, plan = run(LOAD, sunday, 0, kept=0.9, one_way=one_way)
    print(f"  {cost:.0f} USD, charge {plan['charge']}, deliver {plan['deliver']}")

# A whole day in a foundry: two shifts, dear power in the evening
load = [3] * 6 + [6, 9, 10, 10, 11, 10, 8, 10, 11, 12, 12, 11, 9, 7, 5, 4, 3, 3]
price = [38, 35, 33, 32, 34, 40, 62, 85, 90, 78, 66, 58, 52, 50, 55, 68, 88, 120, 135, 128, 98, 72, 55, 45]
for peak_price in (100, 300):
    without = sum(p * x for p, x in zip(price, load)) + peak_price * max(load)
    print(f"24 hours, {peak_price} USD per megawatt of the highest hour: {without:,.0f} USD without a battery")
    for size in (4, 8, 16):
        cost, plan = run(load, price, peak_price, size=size, kept=0.9)
        print(f"  {size:2} MWh saves {without - cost:5,.0f} USD, highest hour {max(plan['grid']):.2f}")

import highspy
import numpy as np

MONTH = {"demand": [120, 180, 150, 200], "start": 160, "reserve": 30, "truck": 250, "bag": 12, "keep": 1.5}
LEAST, MOST = 80, 400


def best_orders(demand, start, reserve, truck, bag, keep, weeks_on_the_way=1):
    weeks = range(len(demand))
    h = highspy.Highs()
    h.silent()
    h.setOptionValue("mip_rel_gap", 0.0)
    order = [h.addVariable() for _ in weeks]
    send = [h.addBinary() for _ in weeks]
    stock = [h.addVariable(lb=reserve) for _ in weeks]
    for t in weeks:
        # What was there and what arrives, minus what is sold
        before = stock[t - 1] if t > 0 else 0
        arrives = order[t - weeks_on_the_way] if t >= weeks_on_the_way else 0
        h.addConstr(stock[t] - before - arrives == (start if t == 0 else 0) - demand[t])
        h.addConstr(order[t] <= MOST * send[t])
        h.addConstr(order[t] >= LEAST * send[t])
    h.minimize(sum(truck * send[t] + bag * order[t] + keep * stock[t] for t in weeks))
    if h.getModelStatus() != highspy.HighsModelStatus.kOptimal:
        return None
    return h.getInfo().objective_function_value, [round(h.val(q)) for q in order]


def follow(orders, demand, start, **_):
    """Stock at the end of each week if the orders come one week later. Below zero means missing bags."""
    arrives = [0, *orders[:-1]]
    return [int(s) for s in start + np.cumsum(arrives) - np.cumsum(demand)]


if __name__ == "__main__":
    cost, orders = best_orders(**MONTH)
    print(f"{cost:,.0f} USD with orders {orders}, stock {follow(orders, **MONTH)}")
    print("price of a truck and the orders:")
    for truck in (100, 220, 230, 500):
        print(f"  {truck} USD: {best_orders(**{**MONTH, 'truck': truck})[1]}")
    print("starting with 140 bags:", best_orders(**{**MONTH, "start": 140}))

    cost, orders = best_orders(**MONTH, weeks_on_the_way=0)
    print(f"if the model forgets the week on the way: {cost:,.0f} USD with orders {orders}")
    print(f"  but in the shops the stock is then {follow(orders, **MONTH)}")

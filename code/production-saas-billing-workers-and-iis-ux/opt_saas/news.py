"""Tells how the search goes, and stops when somebody asks for it."""
import random

import highspy

EVENT = highspy.cb.HighsCallbackType


def solve(order, tell, stop):
    """tell(profit, at_most) is called for each better plan. stop() ends the search."""
    h = highspy.Highs()
    for name, value in (("output_flag", False), ("threads", 1), ("mip_rel_gap", 0.0)):
        h.setOptionValue(name, value)
    make = {name: h.addIntegral(lb=0, obj=p["profit"]) for name, p in order["products"].items()}
    for machine, hours in order["available_hours"].items():
        h.addConstr(sum(p["hours"][machine] * make[n] for n, p in order["products"].items()) <= hours)
    h.changeObjectiveSense(highspy.ObjSense.kMaximize)

    def better_plan(event):
        tell(round(event.data_out.objective_function_value), event.data_out.mip_dual_bound)

    def may_i_go_on(event):
        if stop():
            event.interrupt()

    h.cbMipImprovingSolution += better_plan
    h.cbMipInterrupt += may_i_go_on
    h.solve()
    return h.modelStatusToString(h.getModelStatus()), round(h.getInfo().objective_function_value)


if __name__ == "__main__":
    rng = random.Random(3)
    machines = [f"machine {i}" for i in range(4)]
    order = {"available_hours": {m: 900 for m in machines},
             "products": {f"product {i}": {"profit": rng.randint(200, 400),
                                           "hours": {m: rng.randint(10, 60) for m in machines}} for i in range(18)}}
    news = []
    status, profit = solve(order, lambda *numbers: news.append(numbers), stop=lambda: False)
    for plan, at_most in news:
        print(f"a plan for {plan}, no plan is above {at_most:.0f}")
    print(status, profit)

    news.clear()
    status, profit = solve(order, lambda *numbers: news.append(numbers), stop=lambda: len(news) >= 3)
    print("stopped after the third plan:", status, profit)

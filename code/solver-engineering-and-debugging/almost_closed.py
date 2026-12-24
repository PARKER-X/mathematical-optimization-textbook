import highspy


def solve(m):
    """20 boxes: rent a site for 500 and pay 1 each, or pay 30 each."""
    h = highspy.Highs()
    h.setOptionValue("output_flag", False)
    is_open = h.addBinary(obj=500)
    own = h.addVariable(lb=0, obj=1)
    bought = h.addVariable(lb=0, obj=30)
    h.addConstr(own + bought >= 20)
    h.addConstr(own <= m * is_open)
    h.run()
    return h.val(is_open), h.val(own), h.getObjectiveValue()


for m in (20, 1_000, 100_000_000):
    is_open, own, cost = solve(m)
    print(f"M = {m:11,}: open {is_open:g}, boxes {own:g}, cost {cost:.4f},"
          f" after rounding: {own:g} <= {m * round(is_open)}"
          f" {own <= m * round(is_open)}")

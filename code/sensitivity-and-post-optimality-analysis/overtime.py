import highspy


def plan(offers):
    """The best plan when assembly hours can be bought. Each offer is (price of an hour, hours on offer)."""
    h = highspy.Highs()
    h.silent()
    valves, pumps = h.addVariable(), h.addVariable()
    bought = [h.addVariable(ub=hours) for _, hours in offers]
    h.addConstr(2 * valves + pumps <= 100)
    h.addConstr(valves + 2 * pumps <= 80 + sum(bought))
    h.maximize(40 * valves + 50 * pumps - sum(price * hours for (price, _), hours in zip(offers, bought)))
    return h.getObjectiveValue(), [round(h.val(one), 6) + 0.0 for one in [valves, pumps, *bought]]


for offers in ([], [(15, 150)], [(15, 60), (18, 60), (22, 60)], [(22, 150)]):
    profit, (valves, pumps, *bought) = plan(offers)
    print(f"offers {offers}\n  buy {bought}, make {valves:g} valves and {pumps:g} pumps, profit {profit:g} USD")

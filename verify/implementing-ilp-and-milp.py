from itertools import product

import numpy as np
from scipy.optimize import linprog

from book import given, same, says

lines = lambda name: [line for line in open(f"../code/implementing-ilp-and-milp/{name}.py.out", encoding="utf-8").read().splitlines() if not line.startswith("#")]


def ship(is_open, fixed=(500, 400), room=(100, 80), need=(40, 50, 30), cost=((4, 6, 9), (7, 5, 3)), fractions=False, pairs=False):
    """The cheapest cost if these warehouses are open, or with fractions of them."""
    n, m = len(fixed), len(need)
    rows, right = [], []
    for w in range(n):
        rows.append([-room[w] * (v == w) for v in range(n)] + [int(v == w) for v in range(n) for _ in range(m)]), right.append(0)
        if pairs:
            for s in range(m):
                rows.append([-need[s] * (v == w) for v in range(n)] + [int((v, t) == (w, s)) for v in range(n) for t in range(m)]), right.append(0)
    equal = [[0] * n + [int(t == s) for _ in range(n) for t in range(m)] for s in range(m)]
    limits = [(0, 1) if fractions else (y, y) for y in is_open] + [(0, None)] * (n * m)
    result = linprog([*fixed, *np.ravel(cost)], A_ub=rows, b_ub=right, A_eq=equal, b_eq=need, bounds=limits)
    return result.fun if result.success else float("inf")


best = min(ship(y) for y in product((0, 1), repeat=2))
short, longer = ship((1, 1), fractions=True), ship((1, 1), fractions=True, pairs=True)
says("North costs # USD a day and has room for # boxes. South costs # and has room for #. Ada needs # boxes, Bo # and Cy #", 500, 100, 400, 80, 40, 50, 30), says("| North | # | # | # |", 4, 6, 9), says("| South | # | # | # |", 7, 5, 3)
says("Let $y_w$ be # if the warehouse $w$ opens, and else #", 1, 0), says("the right side is #", 0)
says("because # boxes do not fit into one. It costs $# + # + # + # + # = #$", 120, 500, 400, 160, 250, 90, best), says("opens only # of North. It ships # of # boxes from there, so #% of the rent is enough. That gives $# + # + # = #$", 0.4, 40, 100, 40, 200, 400, 500, short), says("open # of a warehouse", 0.4), says("no real plan costs less than #", short), says("the bound is #. It is closer to #, so", round(longer, 2), best), given("for $y = 0$ and $y = 1$ both", "both values"), given('Not 1,000,000, "to be safe"', "an example"), given("has a 1 for each whole variable", "code"), given('"between 0 and 1"', "code")

table = [line.replace("%", "").split() for line in lines("stop_early")[1:]]
says("a town with # sites for a depot and # shops", 25, 60), says("We asked for #% and got a plan that costs #. The proof later shows that # is the best. So the true loss was #%, much less than the gap of #%", float(table[1][0]), float(table[1][1]), float(table[3][1]), round((4733.5 - 4695.1) / 4695.1 * 100, 1), float(table[1][3]))
given("a forecast that is wrong by 10%", "an example"), given("A gap of 1% is a good first choice", "advice"), given("We allowed a gap of 30%", "the program")
assert [line.split(" | ")[1:3] for line in lines("what_optimal_means")] == [["Optimal", "Optimal Solution Found"], ["Optimal", "Solution Found"], ["Optimal", "Optimal Solution Found"]]
turns = lines("only_when_needed")
value = lambda line: float(line.split("bound ")[1].split(",")[0])
says(r"The town has $# \cdot # = #$ pairs", 25, 60, 1500), says("With # of the # limits, the bound went from # to #", int(turns[-1].split()[1]), 1500, value(turns[0]), value(turns[-2])), says("so with all # the bound", 1500), given("a tour with 50 stops", "an example")
says("It is an expensive plan,* # against #", float(lines("start")[1].split()[-1]), float(table[3][1])), given("at most 100 boxes leave it", "an example")

third = dict(fixed=(500, 400, 300), room=(100, 80, 60), cost=((4, 6, 9), (7, 5, 3), (5, 8, 6)))
choices = sorted((round(ship(y, **third)), y) for y in product((0, 1), repeat=3) if ship(y, **third) < 1e9)
same([cost for cost, _ in choices], [int(line.split()[1]) for line in lines("three_plans")[:-1]])
says("for # USD. The next one, North and South, costs #. That is #% more", choices[0][0], choices[1][0], round((1400 / 1240 - 1) * 100)), says('"Avoiding East costs us # a day', 1400 - 1240), given("If you have 12.5 kg, count in units of 100 grams", "an example")

says("You need # parts", 500), says("| A | # | # | # |", 1000, 10, 300), says("| B | # | # | # |", 400, 12, 400), says("| C | # | # | # |", 250, 13, 250)
pair = lambda a, b, first, x, second, y: (a + b, first, x, second, y, a + b + first * x + second * y)
says(r"A and B: $# + # \cdot # + # \cdot # = #$", *pair(1000, 400, 300, 10, 200, 12)), says(r"A and C: $# + # \cdot # + # \cdot # = #$", *pair(1000, 250, 300, 10, 200, 13)), says(r"B and C: $# + # \cdot # + # \cdot # = #$", *pair(400, 250, 400, 12, 100, 13)), says("too high for # parts", 300)
given("`q[s] <= min(room[s], 500)", "code"), says("the smaller number is #", min(400, 500)), given("could deliver 9,000 parts", "an example"), given("still write 500", "the example")
given("may return 0.9999999", "an example"), given("`value > 0.5`", "code"), given("`value == 1`", "code"), says("accepts # as zero. With $M = #$", 0.000001, 1000000), same(0.000001 * 1000000, 1)
says('"This plan costs #. No plan costs less than #', round(float(table[1][1]) + 0.01), round(float(table[1][2]))), given("with a gap of 3%", "an example"), given("at most 3% above", "the example")

# Exercises
given("trucks between 0 and 10", "the exercise"), given('"trucks", 0, 10, cat', "code"), given('"Binary" sets the bounds 0 and 1', "a definition"), given("trucks may be −3", "an example")
says("room for #, #, #, # and # boxes", 60, 70, 50, 80, 40), says("a plan for # boxes? For #", 120, 160), given('<= 2, "at_most_two"', "code"), says("room for $# + # = #$. So # boxes are possible and # are not", 80, 70, 150, 120, 160), says("hold at most # boxes. You need #", 150, 160)
given("$x_1$, $x_2$ (any amount from 0)", "the exercise"), given("integrality=[0, 0, 1]` and `bounds=Bounds(0, [np.inf, np.inf, 1])", "code"), given("uses 0 to infinity. So $y$ can be 0, 1, 2, 3", "the default"), says('"load ≤ # · y", the model may rent the same warehouse three times and store #', 100, 300)
given("after 30 seconds", "the exercise"), says("The plan costs #, and the bound is #. How", 1417, 1400), given("and the bound is 1,400?", "the exercise"), says(r"$(# - #) / # = #\%$. No plan can save more than #", 1417, 1400, 1417, round(17 / 1417 * 100, 1), 17), says("at least #. It does", 1400), says("If it costs #, you know at once that its gap is at most #%", 1500, round(100 / 1500 * 100, 1))
wide = dict(room=(100, 200))
says("with fractions costs #. Now South's room grows from # to #, for the same # USD", 1100, 80, 200, 400), says("its road and #/# = # for the rent. From South, it costs its road and #/# = #", 500, 100, 5, 400, 200, 2), says("Ada: North $# + # = #$, South $# + # = #$", 4, 5, 9, 7, 2, 9), says("Bo: North #, South #", 6 + 5, 5 + 2), says("Cy: North #, South #", 9 + 5, 3 + 2)
says(r"The bound is $# \cdot # + # \cdot # + # \cdot # = #$", 40, 9, 50, 7, 30, 5, ship((1, 1), fractions=True, **wide)), says("only South costs $# + # + # + # = #$. Only North has no room for #. Both cost #. So the best is #", 400, 280, 250, 90, ship((0, 1), **wide), 120, ship((1, 1), **wide), min(ship(y, **wide) for y in product((0, 1), repeat=2)))
says(r"$(# - #)/# = #\%$. South is used for # of # at most", 1020, 860, 1020, round(160 / 1020 * 100, 1), 120, 200), says(r"$\min(#, #) = #$ in front", 200, 120, 120)
assert ship((1, 1), fractions=True, room=(100, 120)) > 860

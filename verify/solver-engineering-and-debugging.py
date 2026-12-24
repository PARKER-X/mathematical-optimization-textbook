import math

import numpy as np
from scipy.optimize import linprog

from book import given, same, says

lines = lambda name: [line for line in open(f"../code/solver-engineering-and-debugging/{name}", encoding="utf-8").read().splitlines() if not line.startswith("#")]
ROWS = np.array([[2, 4, 3], [1, 2, 1], [1, 3, 2], [1, 1, 1], [-1, 0, 0], [0, -1, 0], [0, 0, 1]])
PROFIT = np.array([3, 8, 5])


def day(bread=50, cakes=40, oven=240, turn=1, goal=PROFIT, skip=()):
    rows, right = ROWS * np.array([1, 1, 1, 1, turn, 1, 1])[:, None], np.array([oven, 150, 200, 120, -bread * turn, -cakes, 30])
    keep = [i for i in range(7) if i not in skip]
    return linprog(-goal, A_ub=rows[keep], b_ub=right[keep])


same([day().status, day(cakes=35).status, day(bread=40).status, day(oven=260).status, day(cakes=35.01).status, day(bread=40.01).status, day(oven=259.9).status], [2, 0, 0, 0, 2, 2, 2])
given("500 instead of 50", "an example"), says("the customers want # breads and # cakes", 50, 40)
says(r"# breads need $# \cdot # = #$ oven minutes, and # cakes need $# \cdot # = #$. Together that is #. The oven has #", 50, 50, 2, 100, 40, 40, 4, 160, 260, 240), given('"At most 30 pies"', "the example")
given(r"$s_i \ge 0$", "a formula"), says("The program says: # cakes fewer", 5), says("# more oven minutes, # breads fewer, or # cakes fewer. The solver took", 20, 10, 5), says("would be $#/# = #$", 20, 60, round(20 / 60, 2))
says("costs # USD, a bread #, a minute of overtime #. Then the total means something: # USD, # USD, or # USD", 12, 4, 0.5, 5 * 12, 10 * 4, 20 * 0.5), given('Not "row 5 violated by 5"', "an example"), says("short by # minutes. You can bake # breads fewer, or # cakes fewer, or start # minutes", 20, 10, 5, 20)
wrong, right = day(cakes=25, turn=-1), day(cakes=25)
given('"at most 50" instead of "at least 50"', "the example"), says("earned # USD instead of #, and had no bread", round(-wrong.fun), round(-right.fun)), same(round(wrong.x[0], 6), 0)
tiny = day(bread=0, cakes=0, oven=12)
says("An oven for # minutes and no orders. The best is # cakes, for # USD", 12, round(tiny.x[1]), round(-tiny.fun)), given("makes up 40 days", "the program"), given("Among 40 days", "the program")
found = [[word == "FOUND" for word in line[22:].split()] for line in lines("four_tests.py.out")[1:]]
same([sum(row[k] for row in found) for k in range(4)], [1, 2, 4, 1]), same([found[0].count(True), int(found[1][3]), int(found[2][0])], [0, 1, 1])

given("broken by about 0.000001", "a usual setting"), given('accepts 0.0000002 as "zero"', "the program")
says("You need # boxes. You can rent a site for # USD and pay # for each box, or buy each for #", 20, 500, 1, 30), says(r"opens the site by #. Then $# \cdot # = #$ boxes are allowed. It pays $# \cdot # = #$ USD of rent. The total is # instead of #", 2e-7, 1e8, 2e-7, 20, 500, 2e-7, 0.0001, 20.0001, 520)
assert "open 2e-07, boxes 20, cost 20.0001" in lines("almost_closed.py.out")[2]
says('rounds "open" to #, and has a closed site with # boxes', 0, 20), says("Here it is #. Round", 20), given("between about 0.001 and 1,000,000", "advice"), given("`if open == 1`, the solver returned 0.999998", "an example")

log = "\n".join(lines("town.log"))
says("with # sites and # shops. A few", 25, 60), says("go from # to #, and the costs from # to #", 1, 200, 1, 800), given("`1e-06` next to `1e+08`", "an example"), says("from # to # before any branching", 4224.4, 4503.0), says("there at node #. All # nodes", 0, 39)
for text in ("Matrix  [1e+00, 2e+02]", "Cost    [1e+00, 8e+02]", "4224.43919", "4503.041416    4695.1", "Nodes             39"):
    assert text in log

race = lines("fair_race.py.out")
seeds, short, longer = (eval(race[i].split(":")[1]) for i in range(3))
says("The work goes from # to # steps. So a difference of # or #%", min(seeds), max(seeds), 20, 30), same(max(seeds) / min(seeds) > 1.3, True)
says("In # of # towns,", sum(b < a for a, b in zip(short, longer)), 12), says("it needs # times as much", round(longer[3] / short[3], 1))
middle = lambda values: math.exp(sum(math.log(v + 100) for v in values) / 12) - 100
says("model is worse: # against #", round(sum(longer) / 12), round(sum(short) / 12)), says("the longer model is #% better", round((1 - middle(longer) / middle(short)) * 100)), says("The shift $s$, here #", 100), says("With # towns, more", 12), given(r"\tfrac{1}{n}", "a formula")
says("can be numbered in # ways", math.factorial(5)), given('"truck 1 carries at least as much as truck 2"', "an example")

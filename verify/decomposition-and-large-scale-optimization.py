from fractions import Fraction as F
from itertools import product
from math import ceil

import numpy as np
from book import given, same, says
from scipy.optimize import linprog

lines = lambda name: open(f"../code/decomposition-and-large-scale-optimization/{name}.py.out", encoding="utf-8").read().splitlines()[1:]
mill, plant, prices = map(lines, ("patterns", "benders", "lagrange"))

says("with # customers, there are already more than a billion ways", 30), same(2**30 > 10**9, True)
given("with 1,000 limits has a best corner with at most 1,000 variables", "an example")
widths, needs = [45, 36, 31, 14], [97, 610, 395, 211]
says("rolls that are # cm wide", 100), says("| width | # cm | # cm | # cm | # cm |", *widths), says("| pieces | # | # | # | # |", *needs), says("two pieces of # and two of #. We want", 36, 14)
every = [p for p in product(range(3), range(3), range(4), range(8)) if 0 < np.dot(p, widths) <= 100]
says("This small mill has #. A real one with # widths", len(every), 40)


def master(patterns):
    res = linprog(np.ones(len(patterns)), -np.array(patterns).T, -np.array(needs))
    return res.fun, -res.ineqlin.marginals, res.x


four = [[2, 0, 0, 0], [0, 2, 0, 0], [0, 0, 3, 0], [0, 0, 0, 7]]
total, price, x = master(four)
given(r"a piece of 36 cm is worth $\frac12$ roll", "computed next"), given("more than 1, the pattern pays", "the rule"), given(r"$1 - \sum_i \pi_i a_i < 0$", "the rule"), given(r"\sum_i w_i a_i \le 100", "the example"), given("whole numbers $a_i \\ge 0$", "a formula"), given("is worth at most 1, then", "the rule"), given("this problem in 1961", "the source")
says("*Round #.* The four simple patterns need $# + # + # + # = #$ rolls", 1, *[round(v, 2) for v in x], round(total, 2))
given(r"$\frac12$, $\frac12$, $\frac13$ and $\frac17$", "computed next"), same([round(p, 9) for p in price], [0.5, 0.5, round(1 / 3, 9), round(1 / 7, 9)])
says("two pieces of # fill # cm, and two of # fill the rest", 36, 72, 14), same(72 + 28, 100)
value = lambda price, p: float(np.dot(price, p))
given(r"$2 \cdot \frac12 + 2 \cdot \frac17 = 1.286$", "computed next"), same(round(max(value(price, p) for p in every), 3), round(2 / 2 + 2 / 7, 3))
total2, price2, _ = master(four + [[0, 2, 0, 2]])
says("*Round #.* Now # rolls. A piece of # has the price #", 2, round(total2, 2), 14, round(price2[3])), says("is one piece of # and two of #: # cm, worth", 36, 31, 98), given(r"$\frac12 + \frac23 = 1.167$", "computed next"), same(round(max(value(price2, p) for p in every), 3), round(0.5 + 2 / 3, 3))
total3, price3, _ = master(four + [[0, 2, 0, 2], [0, 1, 2, 0]])
says("*Round #.* Now # rolls, with the prices #, #, # and #. No pattern is worth more than #. Done, with # of # patterns", 3, round(total3, 2), *[round(abs(p), 4) for p in price3], round(max(value(price3, p) for p in every), 9), 6, 37)
says("# rolls is a bound: nobody needs fewer than #. Rounding up gives #", round(total3, 2), ceil(total3), 454), says("The best is #, as the last", 453)
assert mill[3].startswith("rounded up: 454") and "whole rolls: 453" in mill[4]
says("is worth #, divide all prices by #. Then no pattern is worth more than #", 1.167, 1.167, 1), says("at least $# / # = #$ rolls are needed", 485.17, 1.167, round(total2 / (7 / 6), 1))

# Steel
says("share # tons of steel. North earns # per unit and needs # ton for it. South earns # and needs # tons. Each can make up to # units", 16, 5, 1, 8, 2, 10)
says("At # per ton, both earn with each unit, and both want to make #. They ask for # tons", 3, 10, 10 + 20), same([5 - 3 > 0, 8 - 2 * 3 > 0, 5 - 4.5 > 0, 8 - 2 * 4.5 < 0, 8 - 2 * 4], [True, True, True, True, 0])
says("At # per ton, South loses money and makes nothing. North makes #. Only # tons are used", 4.5, 10, 10), says("At exactly #, South does not care. It earns # with any amount", 4, 0)
says("So # is the right price", 4), says("South could make # or #, and both are wrong. The best is #, because North needs # tons and leaves #. Together they earn $# + # = #$", 0, 10, 3, 10, 6, 50, 24, 74)
same(-linprog([-5, -8], [[1, 2]], [16], bounds=(0, 10)).fun, 74)
says('"all #". Take #% of the first and #% of the second. That is # units', 10, 70, 30, 3), given("add up to 1 for each block", "the rule")

# Lines
says("With # futures the model", 10000), says("and hopes for #. <Gu", 0), given(r"$Wy \ge h - Tx$ and $y \ge 0$", "a formula"), given(r"\le q,\ u \ge 0", "a formula"), given("the method in 1962", "the source")
futures = [3, 5, 9]
later = lambda x: sum(F(min(x, d) + 6 * max(0, d - x)) for d in futures) / 3
slope = lambda x: F(-5 * sum(d > x for d in futures), 3)
total = lambda x: 2 * x + later(x)
says("To build one unit costs #. Later, #, # or # units are needed, with equal chances. A unit from our plant costs #, from elsewhere #", 2, *futures, 1, 6)
given(r"*Guess* $x = 0$. All must be bought. That costs $6 \cdot \frac{3 + 5 + 9}{3} = 34$, and each unit of size would save 5. The line is $\theta \ge 34 - 5x$", "computed next"), same([later(0), slope(0)], [34, -5])
x2 = F(34, 5)
start = lambda x: later(x) - slope(x) * x
says("where it reaches #: $x = #$, for #. In truth, the total is #", 0, float(x2), float(2 * x2), round(float(total(x2)), 2)), given(r"$-\frac53$", "computed next"), same(slope(x2), F(-5, 3))
given(r"$\theta \ge 20.67 - 1.67x$", "computed next"), same([round(float(start(x2)), 2), round(5 / 3, 2)], [20.67, 1.67])
x3 = (start(0) - start(x2)) / (slope(x2) - slope(0))
says("cross at $x = #$, for #. In truth #. New line", x3, 2 * x3 + 34 - 5 * x3, round(float(total(x3)), 2)), given(r"$\theta \ge 29 - 3.33x$", "computed next"), same([start(x3), round(float(slope(x3)), 2)], [29, -3.33])
x4 = (start(x3) - start(x2)) / (slope(x2) - slope(x3))
says("cross at $x = #$, for #. In truth also #", x4, round(float(2 * x4 + start(x2) + slope(x2) * x4), 2), round(float(total(x4)), 2)), same(min(total(F(k, 10)) for k in range(101)), total(5))
says("one unit saves # if it is needed and costs #", 5, 2), given(r"above $\frac25$", "computed next"), same(F(2, 3) > F(2, 5) > F(1, 3), True)
assert plant[-1] == "build 5.00: at least 22.33, at most 22.33"
given(r"(h - Tx) \le 0$", "a formula")

# Prices
assert prices[1] == "plain relaxation 39.33, with prices 42.00, true cost 42"
says("gives the bound #. The prices give #", 39.33, 42)
given("half of route 17", "a name"), given("with $x_{17} = 0$ and $x_{17} = 1$", "a name"), given("It is route 17", "a name"), given('"Are customers 4 and 9', "names")
says('"# rolls or more are needed, and this plan uses #."', 453, 454)

# Exercises
p = [0.6, 0.3, 0.25, 0.1]
says("has the prices #, #, # and # for the widths #, #, # and #", *p, *widths), says("two pieces of #; one each of #, # and #; one of #, one of # and one of #", 45, 45, 36, 31, 45, 36, 14)
says("*Two of #:* # cm, worth #. It pays. The reduced cost is $# - # = #$", 45, 90, 1.2, 1, 1.2, -0.2), says("*#, # and #:* # cm. Too long", 45, 36, 31, 112), says("*#, # and #:* # cm, worth $# + # + # = #$", 45, 36, 14, 95, 0.6, 0.3, 0.1, 1)
says("the mill needs # rolls, and the best new pattern is worth #", 500, 1.25), says("if it is worth #? <", 1.01), says("Divide the prices by #: they are then allowed, and they prove at least $# / # = #$ rolls. So the best is between # and #", 1.25, 500, 1.25, 400, 400, 500), says("With #, it is at least $# / # = #$, so # whole rolls. The plan is at most about #%", 1.01, 500, 1.01, round(500 / 1.01, 2), 496, 1)
says("To build a unit costs #, and exactly # units are needed later. A unit from the plant costs #, from elsewhere #. The size is between # and #", 2, 5, 1, 6, 0, 6)
given(r"$x = 0$: later cost 30, slope $-5$. Line: $\theta \ge 30 - 5x$. Bounds: 0 and 30", "computed next"), same([6 * 5, 1 - 6], [30, -5])
given(r"takes $x = 6$, where the line gives 0, for 12. Later cost 5, slope 0. Line: $\theta \ge 5$. The true total is 17. Bounds: 12 and 17", "computed next"), same([30 - 5 * 6, 2 * 6, 12 + 5], [0, 12, 17])
says("cross at $x = #$: $# + # = #$. In truth #. Done", 5, 10, 5, 15, 15)
says("with the values #, # and # and the costs #, # and #. The budget is #", 10, 7, 6, 6, 4, 4, 8), given(r"for $\lambda = 1$, $1.5$ and $2$", "the exercise")
bound = lambda t: 8 * t + sum(max(0, v - t * c) for v, c in ((10, 6), (7, 4), (6, 4)))
given(r"$\lambda = 1$: $8 + 4 + 3 + 2 = 17$", "computed next"), given(r"$\lambda = 1.5$: $12 + 1 + 1 + 0 = 14$", "computed next"), given(r"$\lambda = 2$: $16$, and", "computed next"), same([bound(1), bound(1.5), bound(2)], [17, 14, 16])
says("of these bounds is #. *Plans:* the second and third project cost # and are worth #. The first alone is worth #. So # is", 14, 8, 13, 10, 13)
lp = -linprog([-10, -7, -6], [[6, 4, 4]], [8], bounds=(0, 1)).fun
says("$# + # = #$. Since", 7, 6.67, round(lp, 2)), given(r"with $\lambda = \frac53$", "computed next"), same(bound(F(5, 3)), F(41, 3)), same(round(lp, 6), round(41 / 3, 6))
given(r"we need $y \ge 1 - x$, at a cost of 1 per unit, with $y$ a whole number and $0 \le x \le 1$. For $x = 0.5$, we must take $y = 1$, so the later cost is 1. The linear problem says 0.5, and its line is $\theta \ge 1 - x$", "the example"), says("*At* $x = #$ the line gives # and the truth is #", 0.5, 0.5, 1), given("stay at $x = 0.5$ forever", "the example"), given("*And if* $x$ *is 0 or 1 only?* Then the true costs at these two points are 1 and 0", "the example")
given(r"*upper* bound: $8\lambda$ plus", "the budget")
given("is at most 0, and the plan costs", "derived in the text"), given("the added part is 0 for the true", "derived in the text"), given("back to 0 if", "a rule"), given("between 0 and 2", "a rule")
given(r"with $\lambda \ge 0$ for limits", "a formula")

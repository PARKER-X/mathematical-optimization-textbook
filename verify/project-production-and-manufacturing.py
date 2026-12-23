import sys

import numpy as np
from scipy.optimize import linprog

from book import given, same, says

sys.path.append("../code/project-production-and-manufacturing")
import every_plan as small
from workshop import WEEK, best_plan, review, with_hours

products = WEEK["products"]
V, P, M = products.values()
MACHINES = list(WEEK["hours"])


def change(product, **new):
    return {**WEEK, "products": {**products, product: {**products[product], **new}}}


def solved(week, must_run=()):
    plan = best_plan(week, must_run)
    return tuple(plan.values()), review(week, plan)[0]


def fractions(big=None, setup_line=True, setup_hours=True, whole=False, smallest=True):
    """The workshop with some of its lines left out or changed"""
    d = list(products.values())
    rows, limits = [], []
    for i, machine in enumerate(MACHINES):
        rows.append([p["piece"][i] for p in d] + [p["setup"][i] * setup_hours for p in d])
        limits.append(WEEK["hours"][machine])
    for j, p in enumerate(d):
        one = np.eye(3)[j]
        if setup_line:
            rows.append([*one, *(-(big or p["most"]) * one)])
            limits.append(0)
        if big:
            rows.append([*one, 0, 0, 0])
            limits.append(p["most"])
        if smallest:
            rows.append([*-one, *(p["least"] * one)])
            limits.append(0)
    answer = linprog([-p["margin"] for p in d] + [p["fee"] for p in d], rows, limits, bounds=[(0, None)] * 3 + [(0, 1)] * 3, integrality=int(whole))
    return answer.x, -answer.fun


# The data
given("From 98 to 106 hours", "the range of the table below")
says(
    "Margin per piece | # USD | # USD | # USD | | | Setup cost | # USD | # USD | # USD | | | Pieces, if it runs | # to # | # to # | # to #",
    *small.margin, *small.fee, V["least"], V["most"], P["least"], P["most"], M["least"], M["most"],
)
for i, (words, machine) in enumerate([("CNC", "CNC"), ("Heat treatment", "heat treatment"), ("Assembly", "assembly")]):
    each = [value for p in products.values() for value in (p["piece"][i], p["setup"][i])]
    says(f"{words}: per piece, setup | # h, # h | # h, # h | # h, # h | #", *each, WEEK["hours"][machine])
given("$40v + 50p + 75m - 200r_v - 150r_p - 450r_m$", "the margins and setup costs from the table, checked above")
given("1 if product $i$ runs, 0 if not", "a yes or no")
given("$2v + p + 3m + 4r_v + 3r_p + 6r_m \\le 120$", "the first row of the table, checked above")
given("have 120 hours next week", "the message")

# Lines left out
x, value = fractions(setup_line=False, smallest=False, whole=True)
says("It makes # valves and # pumps, reports # USD", x[0], x[1], value)
same(x[2:], [0, 0, 0, 0])
given("$r_v = r_p = r_m = 0$", "checked above")
for words in ["If $r_i = 0$, we want $x_i \\le 0$. If $r_i = 1$", "should be 0 for $r_i = 0$ and $U_i$ for $r_i = 1$", "If $r_i = 1$, we want $x_i \\ge L_i$. If $r_i = 0$, then $x_i \\ge 0$", "$v \\le 45r_v$ and $v \\ge 10r_v$", "\\{0, 1, 2, \\dots\\}", "\\{0, 1\\}", "by 69 percent", "pays 69 percent", "$p \\le 40r_p$"]:
    given(words, "the two cases of a yes or no, or the data")
short = with_hours("CNC", 60)
best = max((plan for v in range(46) for p in range(41) if (plan := (v, p)) and 2 * v + p + 4 * (v > 0) + 3 * (p > 0) <= 60 and v + 1.5 * p + (v > 0) + (p > 0) <= 90 and v + 2 * p + (v > 0) + (p > 0) <= 100), key=lambda q: 40 * q[0] + 50 * q[1] - 200 * (q[0] > 0) - 150 * (q[1] > 0))
says("had only # hours. Without the line, the solver would set up for valves and make # of them", 60, best[0])
x, value = fractions()
says("Dana cannot deliver # pumps", 27.5)
says("It makes # valves and # pumps, and it lets the pumps run by #, because $# / # = #$", x[0], x[1], x[4], x[1], 40, x[1] / 40)
assert round(100 * x[4]) == 69
says("It promises # USD, more than", value)
says("nobody can do better than # USD", value)
says("bounds like the # USD from above", value)
says("where it was # USD before", value)
says("with # in place of the true limits, the relaxation promises # USD", 1000, fractions(big=1000)[1])

# By hand
fee = 200 + 150
says("cost $200 + 150 = #$ USD and take $4 + 3 = #$ CNC hours and $1 + 1 = #$ hours of assembly", fee, 7, 2)
given("cost $200 + 150", "the setup costs")
given("take $4 + 3", "the setup hours")
given("and $1 + 1 =", "the setup hours")
says("$$2v + p \\le #, \\qquad v + 2p \\le #.$$", 120 - 7, 100 - 2)
given("$$2v + p", "the hours per piece")
given("v + 2p \\le 98", "the hours per piece")
v, p = np.linalg.solve([[2, 1], [1, 2]], [113, 98])
says("$v = # \\approx #$ and $p = # \\approx #$", 128 / 3, v, 83 / 3, p)
same([v, p], [128 / 3, 83 / 3])
given("are $(42, 28)$, $(43, 27)$, $(42, 27)$ and $(43, 28)$", "the whole numbers around the corner")
says("needs # of the # CNC hours", 2 * 43 + 28, 113)
for a, b in [(42, 28), (43, 27)]:
    says(f"$({a}, {b})$: $40 \\times {a} + 50 \\times {b} - 350 = #$ USD", 40 * a + 50 * b - fee)
    given(f"$({a}, {b})$: $40 \\times {a} + 50 \\times {b} - 350", "the plan and the prices")
says("$(42, 27)$: $#$ USD", 40 * 42 + 50 * 27 - fee)
given("- $(42, 27)$:", "the plan")
says("$42 + 1.5 \\times 28 + 2 = #$ of its # hours", 42 + 1.5 * 28 + 2, 90)
given("needs $42 + 1.5 \\times 28 + 2", "the plan and the hours per piece")
ideal = 40 * v + 50 * p - fee
says("could bring more than # USD. All prices are multiples of #, so # is the only", ideal, 10, ideal)
says("So # USD is the best for this choice", 2730)
says("$2^3 = #$ ways", 8)
given("in $2^3", "three products")

table = {}
for plan in small.possible:
    table.setdefault(tuple(n > 0 for n in plan), (plan, small.money(plan)))
for words, runs in [("Nothing", (0, 0, 0)), ("Manifolds", (0, 0, 1)), ("Valves", (1, 0, 0)), ("Pumps", (0, 1, 0)), ("Valves and manifolds", (1, 0, 1)), ("Pumps and manifolds", (0, 1, 1)), ("All three", (1, 1, 1)), ("Valves and pumps", (1, 1, 0))]:
    plan, money = table[tuple(map(bool, runs))]
    says(f"| {words} | (#, #, #) | # USD |", *plan, money)
says("For # products there are # choices", 30, 2**30)

# The answer
plan, money = solved(WEEK)
same(plan, small.possible[0])
same(money, small.money(small.possible[0]))
says("The best plan is # valves, # pumps and no manifolds, for # USD", plan[0], plan[1], money)
says("$2 \\times 42 + 28 = #$ | $4 + 3 = #$ | # | #", 112, 7, 119, 120)
says("$42 + 1.5 \\times 28 = #$ | $1 + 1 = #$ | # | #", 84, 2, 86, 90)
says("$42 + 2 \\times 28 = #$ | $1 + 1 = #$ | # | #", 98, 2, 100, 100)
same(list(review(WEEK, best_plan(WEEK))[1].values()), [119, 86, 100])
given("| $2 \\times 42 + 28", "the plan")
given("| $4 + 3", "setup hours")
given("| $42 + 1.5 \\times 28", "the plan")
given("| $42 + 2 \\times 28", "the plan")
given("| $1 + 1", "setup hours")
says("A manifold brings # USD, more", 75)
says("But it needs # hours of assembly", 2.5)
says("a valve brings $40 / 1 = #$ USD, a manifold $75 / 2.5 = #$ USD and a pump $50 / 2 = #$ USD", 40, 75 / 2.5, 25)
for words in ["brings $40 / 1", "a manifold $75 / 2.5", "a pump $50 / 2"]:
    given(words, "margin and hours")
says("Per CNC hour, a pump brings # USD, a manifold # USD and a valve # USD", 50, 75 / 3, 40 / 2)
says("comes a setup of # USD", 450)
same(solved(change("manifolds", margin=95))[0], plan)
jump = solved(change("manifolds", margin=100))[0]
says("At a margin of # USD the plan is still the same, and at # USD it jumps to # pumps and # manifolds", 95, 100, jump[1], jump[2])
same(jump[0], 0)
same(solved(change("manifolds", fee=0))[0], plan)

# The value of an hour
y = np.linalg.solve([[2, 1], [1, 2]], [40, 50])
says("it is # USD for an hour of assembly and # USD for a CNC hour", y[1], y[0])
given("A valve uses 2 and 1 of them and brings 40 USD. A pump uses 1 and 2 and brings 50 USD.", "the data")
given("$$2y_1 + y_2 = 40, \\qquad y_1 + 2y_2 = 50.$$", "the data")
given("gives $3y_2 = 60$", "2 × 50 − 40, checked above")
says("so $y_2 = #$, and then $y_1 = #$", y[1], y[0])
says("$113 \\times 10 + 98 \\times 20 = #$ USD. Minus the setups of # USD, that is # USD", 113 * y[0] + 98 * y[1], fee, 113 * y[0] + 98 * y[1] - fee)
given("are worth $113 \\times 10 + 98 \\times 20", "hours and prices, checked above")
same(113 * y[0] + 98 * y[1] - fee, ideal)
hours = [98, 99, 100, 101, 102, 104, 106, 110, 120]
values = [solved(with_hours("assembly", h))[1] for h in hours]
says("| Assembly hours |" + " # |" * 9, *hours)
says("| Money left (USD) |" + " # |" * 9, *values)
steps = np.diff([solved(with_hours("assembly", h))[1] for h in range(98, 107)])
same(sorted(set(steps)), [10, 40])
says("rises by # USD, which is about # USD for an hour", values[6] - values[0], round((values[6] - values[0]) / 8))
given("the steps are 10 or 40 USD, not 20", "checked above")
says("from # hours on, another hour is worth nothing", 106)
used = review(with_hours("assembly", 106), best_plan(with_hours("assembly", 106)))[1]
same([used["CNC"], used["heat treatment"]], [119, 90])
says("brings about # USD, but only", 20)
second = small.possible[1]
says("The second-best plan, # valves and # pumps, leaves # USD. The difference is # USD", second[0], second[1], small.money(second), money - small.money(second))
given("exactly 42 and 28", "the plan")
given("about 42 to 28", "the plan")
with_manifolds = max(small.money(q) for q in small.possible if q[2] > 0)
says("worse by at least # USD", money - with_manifolds)
says("are worth # USD in all", solved(with_hours("CNC", 160))[1] - money)

# What goes wrong
given("$$v \\ge 10, \\qquad p \\ge 10, \\qquad m \\ge 5.$$", "the message")
given("at least 10 valves, 10 pumps or 5 manifolds", "the message")
wrong, wrong_money = solved(WEEK, products)
says("returns # valves, # pumps and # manifolds, for # USD", *wrong, wrong_money)
says("It is also # USD worse", money - wrong_money)
given("So fix $m = 0$", "the question to ask")
x, value = fractions(setup_hours=False, whole=True)
says("reports # valves and # pumps for # USD", x[0], x[1], value)
says("needs # CNC hours and # hours of assembly", 2 * 44 + 28 + 7, 44 + 2 * 28 + 2)
given("$v \\le 100{,}000 \\, r_v$", "an example of a number that is too large")
says("# valves now need only # of a setup", 42, 42 / 100_000)

# The listings
says("There are # plans with acceptable batches, and # of them", len(small.plans), len(small.possible))
says("returns # or # now and then", 42.00000000001, 27.9999999)
says("# pumps become #", 28, 27)
given("within 0.01% of the best", "the default of mip_rel_gap in the documentation of HiGHS")
import thirty_products as big

says("the solver needed # nodes", big.nodes)
bounds = [100 * (big.solve(size, whole=False)[0] / big.money - 1) for size in (big.most, np.full(big.N, 100_000))]
says("promises #% more than the best plan has. With # it promises #% more", bounds[0], 100_000, bounds[1])
same(big.solve(np.full(big.N, 100_000), whole=True)[1], big.nodes)
given("in place of the 100,000", "the number in the listing")

# In practice and after
given("If the model finds 15% more", "an example")
says("Best plan: # USD. With manifolds: # USD.", money, with_manifolds)
says("this costs # USD", money - with_manifolds)
least_hours = sum(p["least"] * p["piece"][0] + p["setup"][0] for p in products.values())
assert least_hours > 40
given("with 40 CNC hours, no plan exists", "the smallest batches alone need more, checked above")
given("for the sake of 10 USD", "the difference to the second-best plan")
says("For a batch of # manifolds, the setup is # USD per piece, and for # it is # USD", 5, 450 / 5, 25, 450 / 25)
says("with # CNC hours, # of them for the setup, at most # valves", 120, 4, (120 - 4) // 2)
given("a variable that is 0 or 1", "a yes or no")

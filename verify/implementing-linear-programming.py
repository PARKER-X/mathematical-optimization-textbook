from scipy.optimize import linprog

from book import given, same, says

lines = lambda name: open(f"../code/implementing-linear-programming/{name}.py.out", encoding="utf-8").read().splitlines()[1:]


def deliver(stock=(60, 50), need=(40, 30, 30), cost=(4, 6, 9, 5, 3, 8), low=0, **options):
    rows = [[1, 1, 1, 0, 0, 0], [0, 0, 0, 1, 1, 1], [-1, 0, 0, -1, 0, 0], [0, -1, 0, 0, -1, 0], [0, 0, -1, 0, 0, -1]]
    return linprog(cost, A_ub=rows, b_ub=[*stock, *(-n for n in need)], bounds=(low, None), options=options)


base = deliver()
total = lambda **change: round(deliver(**change).fun, 6)
says("have # and # boxes. Ada needs #, Bo # and Cy #", 60, 50, 40, 30, 30), says("| north | # | # | # | # |", 4, 6, 9, 60), says("| south | # | # | # | # |", 5, 3, 8, 50), says("| needs | # | # | # | |", 40, 30, 30)
given(r"x_{ds} \ge 0", "a formula"), given("With 200 depots", "an example"), given("`lowBound=0` is important", "code")
price = [round(total(**{side: tuple(v + (i == j) for j, v in enumerate(values))}) - total(), 6) for side, values in (("stock", (60, 50)), ("need", (40, 30, 30))) for i in range(len(values))]
same(price, [0, -1, 4, 4, 9])
given("| PuLP, Pyomo, highspy | 0 | −1 | 4 | 4 | 9 |", "computed above"), given("| SciPy | 0 | −1 | −4 | −4 | −9 |", "computed next"), given("| CVXPY | 0 | 1 | 4 | 4 | 9 |", "computed next")
same([round(p) for p in base.ineqlin.marginals], [0, -1, -4, -4, -9])
assert lines("in_cvxpy")[-1] == "prices [0. 1.] [4. 4. 9.]" and lines("in_scipy")[-1] == "prices [-0. -1. -4. -4. -9.]"
for name in ("in_pulp", "in_pyomo", "in_highspy", "in_scipy", "in_cvxpy"):
    assert lines(name)[0] == "cost 500.0"

x = [round(v) for v in base.x]
same(x, [40, 0, 10, 0, 30, 20])
says("north sends # to Ada and # to Cy. South sends # to Bo and # to Cy. It costs $# + # + # + # = #$. North has # boxes left", 40, 10, 30, 20, 160, 90, 90, 160, 500, 60 - 50)
says("from the north, for #. The price is #", 9, 9), says("from there for #, and one less from the north for #. The cost changes by $# - # = #$", 8, 9, 8, 9, -1), says("from the south for #. That box is now missing for Cy, who gets one from the north. The cost changes by $# - # + # = #$", 3, 3, 8, 9, 4), says("It already has # too many. The price is #", 10, 0)
given("Why does SciPy say −4?", "the table"), given('"at least 40" as "minus the sum is at most −40"', "the example")

free = deliver(cost=(4, 6, 9, 5, 0, 8))
closed = deliver(cost=(4, 6, 9, 5, 1000, 8))
given("a missing cost counts as 0", "the example"), says("The cost falls from # to #", 500, round(free.fun)), says("All # boxes for Bo", round(free.x[4])), says("Then the plan costs #", round(closed.fun)), same(round(closed.x[4]), 0)
says("north to Ada (#) and south to Cy (#). And one *less* on these two: north to Cy (#) and south to Ada (#)", 4, 8, 9, 5), says("changes by $# + # - # - # = #$", 4, 8, 9, 5, 4 + 8 - 9 - 5), says("each round saves #", 2), given("Forget `lowBound=0`", "code")
same([deliver(low=None).status, deliver(low=None, presolve=False).status], [2, 3])
says("# units are missing in the depots", 145 - 30 - 110), given('"At most 35 valves" belongs into the variable, as `upBound=35`', "an example"), given("may return 29.9999999", "an example"), given("and not 60", "the example"), given("`_C17`", "a name"), says('"One more box in the south saves you # USD"', 1)

# Exercises
shop = lambda **more: linprog([-40, -50], A_ub=[[2, 1], [1, 2]], b_ub=[100, 80], **more)
says("# USD for a valve and # for a pump, $#v + p \\le #$ machine hours and $v + #p \\le #$", 40, 50, 2, 100, 2, 80), says("The best plan is # valves and # pumps. Both limits are used up, so the unused hours are # and #", *map(round, shop().x), 0, 0)
says(r"# y_1 + y_2 = #, \qquad y_1 + # y_2 = #", 2, 40, 2, 50), says(r"So $y_1 = #$ and $y_2 = #$. *Check:* $# \cdot # + # \cdot # = #$", 10, 20, 100, 10, 80, 20, 2600)
given("prints 10 and 20. SciPy minimizes the loss and prints −10 and −20", "computed next"), same([round(m) for m in shop().ineqlin.marginals], [-10, -20])
less = shop(bounds=[(0, 35), (0, None)])
given('title="At most 35 valves"', "the exercise"), given("Only 35 valves can be sold", "the exercise"), given('lowBound=0, upBound=35)`. Do not drop `lowBound=0`', "code"), says("With # valves, assembly allows $(# - #)/# = #$ pumps. The machine would allow #. The profit is $# \\cdot # + # \\cdot # = #$", 35, 80, 35, 2, less.x[1], 100 - 70, 40, 35, 50, 22.5, -less.fun)
says("has $# - # - # = #$ hours left, so its price is #", 100, 70, 22.5, less.slack[0], 0), says("bring $# - # = #$", 40, 25, -less.upper.marginals[0])
given('title="A sum that must be 100"', "the exercise"), given('together must be 100"', "the exercise"), given("`A_eq=[[1, 1]], b_eq=[100]`", "code"), same(shop(A_eq=[[1, 1]], b_eq=[100]).status, 2), says(r"$#v + #p \le #$. So at most # pieces", 3, 3, 180, 60), says('"You asked for # pieces, but the hours are enough for at most #."', 100, 60)
says("a stock of # for the north instead of #", 30, 60), says("Now # boxes are in stock and # are needed", 80, 100), says('"# units are missing"', 20)
says("Cy has the price #. For how many", 9), says("which has # left. So the price holds for # more. With # boxes needed and # in stock", 10, 10, 111, 110)
same([total(need=(40, 30, 40)) - 500, deliver(need=(40, 30, 41)).status], [90, 2])
says("the north sends # boxes to Cy. So for # fewer boxes, each saves #", 10, 10, 9), says("go to Ada for # instead of #", 5, 4), says("saves only #. The price falls from # to #", 8, 9, 8), given('<SolverLab model="max 40x1 + 50x2; machining: 2x1 + x2 <= 100; assembly: x1 + 2x2 <= 80"', "the workshop"), same([500 - total(need=(40, 30, 20)), total(need=(40, 30, 20)) - total(need=(40, 30, 19))], [90, 8])

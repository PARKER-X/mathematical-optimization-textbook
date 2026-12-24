from itertools import permutations
from math import factorial

import numpy as np
from book import given, same, says
from scipy.optimize import linprog

lines = lambda name: open(f"../code/choosing-the-right-optimization-model/{name}.py.out", encoding="utf-8").read().splitlines()[1:]

given("a routing model with 40,000 switches", "the story")
given("Imagine the answer 2.7. If you can round it without pain, it is an amount. 2,741.3 liters is fine. 2.7 trucks is not", "an example")
for number in range(1, 10):
    given(f"**{number}. ".replace("**", "") + {1: '"How much', 2: '"Who', 3: '"Which', 4: '"How', 5: '"How', 6: '"What', 7: '"How', 8: '"How', 9: '"When'}[number], "a request")
given('10. "In which order', "a request")
given("Try every price from 5 to 50", "an example"), given("as soon as it is in state 3", "an example")
given("Orders of 40 jobs are", "an example")
assert factorial(40) > 1e47
# The rule by due date against every order, for many small days
rng = np.random.default_rng(4)
for _ in range(60):
    need, due = rng.integers(1, 9, 5), rng.integers(1, 30, 5)
    late = lambda order: max(np.cumsum(need[list(order)]) - due[list(order)])
    same(int(late(np.argsort(due))), int(min(late(order) for order in permutations(range(5)))))

given("$y$ is 0 or 1. It delivers $x$, at most 50", "the example"), given(r"0 &\le w \le 50y, \\ x - 50(1 - y) &\le w \le x", "checked next")
for x in np.linspace(0, 50, 11):
    for y in (0, 1):
        same(max(0, x - 50 * (1 - y)), min(50 * y, x)), same(max(0, x - 50 * (1 - y)), y * x)
says("*Check* $y = #$: the first line says $w = #$. The second says that $w$ is between $x - #$ and $x$, which is true for #", 0, 0, 50, 0)
says("*Check* $y = #$: the second line says $w = x$. The first says that $w$ is at most #", 1, 50), given("But it needs the 50", "the example"), given("with 1,000,000 instead of 50", "the example")
says("A budget of # is divided between three regions. One unit brings # in the first region, # in the second and # in the third", 12, 2, 3, 6)
given(r"t \le 2x_1 \\ & t \le 3x_2 \\ & t \le 6x_3 \\ & x_1 + x_2 + x_3 \le 12", "the example")
r = linprog([0, 0, 0, -1], A_ub=[[-2, 0, 0, 1], [0, -3, 0, 1], [0, 0, -6, 1], [1, 1, 1, 0]], b_ub=[0, 0, 0, 12])
given(r"$\frac{t}{2} + \frac{t}{3} + \frac{t}{6} = t = 12$", "computed next"), says("The plan is $(#, #, #)$, and each region gets #", *(round(v, 6) for v in r.x[:3]), round(-r.fun, 6))
says("sends # liters of diesel to # depots", 50000, 30), says("No amount changes by more than # liters", 30)
says(r"If a liter costs at most # USD to deliver, the plan changes by less than $# \times # = #$ USD", 0.4, 30, 0.4, 12), says("The error is below # USD", 12)
given("more than, say, 2 %", "an example")

rule, bound, best = (float(v.split()[-1]) for v in lines("enough")[0].split(":")[1].split(","))
given("*With 60 small projects,* the rule is at most 0.4 % away", "the output")
says("A better method could earn # % at most", round(100 * (bound - rule) / bound, 1))
rule, bound, best = (float(v.split()[-1]) for v in lines("enough")[2].split(":")[1].split(","))
says("up to # % could be missing", round(100 * (bound - rule) / bound, 1)), says("The search finds # instead of #", best, rule)

says(r"gets # calls per hour, and a call takes # minutes. That is $# \times # = #$ minutes, or # hours of talk in each hour", 60, 6, 60, 6, 360, 6), says("agents times hours\" says: *# agents", 6)
phone = lines("phone")
waits = {int(row[0]): float(row.split("formula ")[1].split(",")[0]) for row in phone[4:]}
growing = [float(row.split()[-2]) for row in phone[1:4]]
assert growing == sorted(growing)


def erlang(c, a=6):
    queue = a**c / factorial(c) * c / (c - a)
    return queue / (sum(a**k / factorial(k) for k in range(c)) + queue) * 6 / (c - a)


for agents, wait in waits.items():
    same(round(erlang(agents), 2), wait)
says("the wait falls below # minutes. With # it is about one minute", 4, 8)
assert waits[7] < 4 and abs(waits[8] - 1) < 0.1
says(r"For # nurses, # days and # shifts there are $# \times # \times # = #$ switches", 50, 28, 3, 50, 28, 3, 4200)
says(r"For # stops and # vans, with a switch for each van and each pair of stops, there are $# \times # \times # = #$", 200, 12, 12, 200, 199, 477600)
given("known to within 10 %, a gap of 0.01 % means nothing", "an example"), given("a shop with 3 vans and one with 300", "an example")

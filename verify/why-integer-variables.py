import math
from itertools import product

import numpy as np
from scipy.optimize import LinearConstraint, linprog, milp

from book import given, same, says


def whole(c, A, ub, **k):
    found = milp(-np.array(c), constraints=LinearConstraint(A, ub=ub), integrality=np.ones(len(c)), **k)
    return *(found.x.round(6) + 0.0), round(-found.fun, 6)


def loose(c, A, ub, bounds=(0, None)):
    found = linprog(-np.array(c), A_ub=A, b_ub=ub, bounds=bounds)
    return *(found.x.round(6) + 0.0), round(-found.fun, 6)


VALUE, USE, LIMIT = [5, 4], [[1, 1], [2, 1]], [4.5, 7.2]
def earns(a, b): return 5 * a + 4 * b


a, b, top = loose(VALUE, USE, LIMIT)
given('"The best plan says 2.7 vans.', "the first example")
given("## The plan with 2.7 vans", "the first example")
says("brings # thousand USD a month, and a small one # thousand. Each van needs a driver, and there is work contracted for # drivers", 5, 4, 4.5)
says("a power line of # kilowatts. A large van charges with # kilowatts and a small one with #", 72, 20, 10)
says(r"& #x_1 + #x_2 \\ \text{subject to} \quad & x_1 + x_2 \le # \\ & #x_1 + x_2 \le # \\ & x_1, x_2 \ge #", 5, 4, 4.5, 2, 7.2, 0)
says("$x_1 = #$ and $x_2 = #$, which would earn # thousand", a, b, top)
says("Nobody sells # vans", a)
says('"Take # and #, that is close enough." Check it. Three and two vans need # drivers and # kilowatts', 3, 2, 5, 80)
says('"Then # and #." That works. It earns $# + # = #$, a third less', 2, 1, 10, 4, earns(2, 1))
assert 0.3 < 1 - 14 / top < 0.35
best = whole(VALUE, USE, LIMIT)
says("You can buy # large vans and # small one. That needs # drivers and # kilowatts, and it earns #", 3, 1, 4, 70, best[2])
same(best[:2], (3, 1))
says("may only be # or # is called", 0, 1)
dots = [p for p in product(range(9), repeat=2) if p[0] + p[1] <= 4.5 and 2 * p[0] + p[1] <= 7.2]
says("For the vans there are # of them", len(dots))
says("| Between # and # there is nothing", 2, 3)

far = [p for p in product(range(9), repeat=2) if p[0] + p[1] <= 6 and 9 * p[0] + 5 * p[1] <= 45]
def z(p): return 8 * p[0] + 5 * p[1]
says(r"Take $\max #x_1 + #x_2$ with $x_1 + x_2 \le #$ and $#x_1 + #x_2 \le #$. The plan $(#, #)$ earns #", 8, 5, 6, 9, 5, 45, 3, 3, z((3, 3)))
assert all(z(q) <= 39 for q in far if max(abs(q[0] - 3), abs(q[1] - 3)) == 1)
says("But $(#, #)$ earns #", 5, 0, max(map(z, far)))

# --- Rounding
says("For the vans, the plan $(#, #)$ has", a, b)
says("| Plan | Drivers, at most # | Power, at most # |", 4.5, 7.2)
says("| $(#, #)$ | # | # | not allowed | | $(#, #)$ | # | # | # | | $(#, #)$ | # | # | # | | $(#, #)$ | # | # | # |",
     3, 2, 5, 8, 2, 2, 4, 6, 18, 3, 1, 4, 7, 19, 2, 1, 3, 5, 14)
same([earns(2, 2), earns(3, 1)], [18, 19])
given("With 50 fractional variables there are $2^{50}$ neighbors", "a size")
assert 2**50 > 1e15
says(r"maximize $x_1 + #x_2$ with the single limit $x_1 + #x_2 \le #$. Think of small boxes and one big crate in a truck with room for # boxes", 25, 20, 19, 19)
crate = loose([1, 25], [[1, 20]], [19])
says("one unit of room earns # through boxes, and $#/# = #$ through the crate. So load # of a crate, for a value of #", 1, 25, 20, 25 / 20, crate[1], crate[2])
says("It needs # units of room, and there are #", 20, 19)
says("is # boxes, with value #", *whole([1, 25], [[1, 20]], [19])[::2])
given(r"For every whole number $n \ge 2$", "the theorem, tried below")
given("with fractions is less than 1 away", "the theorem, tried below")
given("whole plan is $n - 1$ away", "the theorem, tried below")
says(r"Maximize $x_1 + (n + #)x_2$ with $x_1 + nx_2 \le n - #$", 1, 1)
given(r"One unit of the limit earns 1 through $x_1$ and $(n + 1)/n$", "tried below")
given(r"the plan is $(0, 1 - \frac{1}{n})$. It rounds down to $(0, 0)$", "tried below")
given("$x_2 = 1$ would need $n$, which is too much. So $x_2 = 0$, and then the best is $x_1 = n - 1$, with value $n - 1$", "tried below")
for n in (2, 3, 10, 57):
    same(np.round(loose([1, n + 1], [[1, n]], [n - 1])[:2], 5), np.round([0, 1 - 1 / n], 5))
    same(whole([1, n + 1], [[1, n]], [n - 1]), (n - 1, 0, n - 1))
says("the single equation $#x_1 - #x_2 = #$", 100, 141, 1)
says("With fractions, $x_1 = #$ and $x_2 = #$ will do. The first whole plan on this line is $x_1 = #$ and $x_2 = #$",
     0.01, 0, *next((x, y) for x in range(200) for y in range(200) if 100 * x - 141 * y == 1))
says("sold with #, # or # tickets. Can a school buy exactly #? With fractions it is trivial: # packs of #", 6, 10, 15, 29, 2.9, 10)
possible = {6 * x + 10 * y + 15 * w for x, y, w in product(range(40), range(25), range(16))}
says("every number above # works", max(set(range(200)) - possible))

# --- What rounding costs
says(r"with $Ax \le b$ and $x \ge #$, where", 0)
says("Each variable loses less than #", 1)
says("For the vans, the bound is $# + # = #$. The true loss from # to # is #. Compared with # that is", 5, 4, 9, top, 14, top - 14, top)
big = loose(VALUE, USE, [4500, 7200])
says("with # drivers and a line for # units plan in the same way. The plan is # large and # small vans, earning #", 4500, 7200, *big)
says("lose less than #, which is not even # percent", 9, 0.05)
assert 9 / big[2] < 0.0005
says(r"With $m$ limits besides $x \ge #$", 0)
given("whether there are 20 products or 20,000", "sizes")
says("It makes # random problems with three limits", 200)
out = [line.split() for line in open("../code/why-integer-variables/how_often.py.out", encoding="utf-8").read().splitlines()[2:]]
shares = [[float(cell.strip("%")) for cell in row] for row in out]
assert all(26 <= row[1] <= 36 for row in shares)  # "breaks a limit in about two of three cases"
same([row[2] for row in shares], sorted((row[2] for row in shares), reverse=True))
assert shares[-1][3] < shares[1][3] and max(row[3] for row in shares) < 8  # "only a few percent, and it falls"
given("10,000.4 bolts", "an example of a size")
says("# ships. Rounding to # removes # percent of the capacity, and rounding to # adds # percent", 1.4, 1, round(100 * 0.4 / 1.4), 2, round(100 * 0.6 / 1.4))

# --- Trucks
def ship(tons): return min((300 * n + 40 * max(0, tons - 10 * n), -n) for n in range(12))


says("ship # tons of wood today. Its own trucks carry # tons each and cost # USD a trip, full or not. A carrier takes any amount for # USD", 47, 10, 300, 40)
says(r"& #n + #s \\ \text{subject to} \quad & #n + s \ge # \\ & n \ge # \text{ whole}, \quad s \ge #", 300, 40, 10, 47, 0, 0)
says("a full truck costs # USD a ton, which is less than #. So everything goes by truck: # trips for # USD", 30, 40, 4.7, 4.7 * 300)
says("*Round up:* # trips for # USD", 5, 1500)
says("# trips, and # tons for the carrier. That is $# + # = #$ USD", 4, 7, 1200, 280, ship(47)[0])
same(-ship(47)[1], 4)
rows = [(40, 4, None), (47, 4, 7), (48, 5, None), (50, 5, None)]
says("| # | # trips | # | # | | # | # trips and # tons | # | # | | # | # trips | # | # | | # | # trips | # | # |",
     40, 4, ship(40)[0], ship(41)[0] - ship(40)[0], 47, 4, 7, ship(47)[0], ship(48)[0] - ship(47)[0],
     48, 5, ship(48)[0], ship(49)[0] - ship(48)[0], 50, 5, ship(50)[0], ship(51)[0] - ship(50)[0])
says("From # to # tons, each ton costs # USD, the price of the carrier. At # the next ton costs only #, because", 40, 47, 40, 47, 20)
same([ship(t + 1)[0] - ship(t)[0] for t in range(40, 47)], [40] * 7)
says("The price with fractions, # USD", 30)
says("$#/# = #$ tons at the carrier's price. A rule like \"send another truck from # tons on\"", 300, 40, 7.5, 7.5)

# --- Counting and bounds
says("# yes-or-no decisions make about a billion plans, and # make about $# \\times #^{30}$", 30, 100, 1.27, 10)
same(round(2**100 / 1e30, 2), 1.27)
assert 1e9 < 2**30 < 1.1e9
says("How do you prove that # is the best", 19)
says("So # is a limit for all whole plans", top)
says("$#x_1 + #x_2$ is a whole number too. So no plan earns more than #", 5, 4, math.floor(top))
says("Somebody proposes # and #, with #", 3, 1, 19)
says(r"it is $(# - #)/# \approx #$ percent. With # it is about # percent. If a gap of # percent", top, 19, 19, round(100 * (top - 19) / 19, 1), 20, round(100 / 19, 1), 5)
says(r"The plan had $x_1 = #$. A whole plan has either $x_1 \le #$ or $x_1 \ge #$", a, 2, 3)
says('title="Proving that # is the best"', 19)
right = loose(VALUE, USE, LIMIT, [(3, None), (0, None)])
says(r"*With $x_1 \ge #$:* the best is $(#, #)$ with #. The value of a whole plan is whole, so here no plan earns more than #", 3, *right, math.floor(right[2]))
says(r"*With $x_1 \le #$:* the best is $(#, #)$ with exactly #", 2, *loose(VALUE, USE, LIMIT, [(0, 2), (0, None)]))
says(r"$x_2 \le #$ gives $(#, #)$ with #", 2, *loose(VALUE, USE, LIMIT, [(0, 2), (0, 2)]))
last = loose(VALUE, USE, LIMIT, [(0, 2), (3, None)])
says(r"$x_2 \ge #$ gives $(#, #)$ with #, so no whole plan there earns more than #", 3, *last, math.floor(last[2]))
says("none of them has more than #. We have a plan with #", 19, 19)
given("a relaxation that promises 20, and the other one that promises 200", "an example of sizes")
given("If a school with 5 classes", "an example of a size")

# --- Practice
given("If demand is known to about 10 percent", "an example")
says("returns #. It treats this as #", 2.9999999, 3)
says("cuts # to #, and a van", 2.9999999, 2)
given('If a warehouse is "0.6 open"', "an example")
says('"This plan earns # USD a month. No plan can earn more than #."', 19000, 20000)
says("changes the plan from # and # to something", 3, 1)
says("What does a gap of # percent mean?* That the true best is at most # percent better", 3, 3)

import sys
from itertools import product

import numpy as np
from scipy.optimize import linprog

from book import given, same, says

PROFIT = {"B": 10, "M": 7, "S": 8, "K": -6, "V": -4}


def seasons(staff):
    for B, M, S, K, V in product((0, 1), repeat=5):
        if B + M + S <= staff and M + S >= 1 and B <= K and S <= K and V >= B + M - 1:
            yield sum(PROFIT[n] * x for n, x in zip("BMSKV", (B, M, S, K, V))), (B, M, S, K, V)


# --- The bakery
given(r"B = \begin{cases} 1 & \text{if we open the beach stand} \\ 0 &", "a definition")
says(r"$M + B + S$ is the *number* of stands. So rule # is $B + M + S \le #$", 2, 2)
says(r"Rule # is $M + S \ge #$. - Rule # says that $B = #$ and $K = #$ must not", 4, 1, 1, 1, 0)
says(r"Rule # is $V \ge B + M - #$. If both are open, the right side is #, and the van is needed. If at most one is open, the right side is # or $#$", 3, 1, 1, 0, -1)
says("a season at the beach brings #, at the market # and at the station #. The kitchen costs # and the van #", 10, 7, 8, 6, 4)
says("#B + #M + #S - #K - #V", 10, 7, 8, 6, 4)
says("choices that rules # and # allow", 2, 4)
def of(*open): return max(p for p, (B, M, S, K, V) in seasons(2) if {n for n, x in zip("BMS", (B, M, S)) if x} == set(open))


says("| beach, station | kitchen | $# + # - # = #$ | | market, station | kitchen | $# + # - # = #$ | | beach, market | kitchen, van | $# + # - # - # = #$ | | market | nothing | # | | station | kitchen | $# - # = #$ |",
     10, 8, 6, of("B", "S"), 7, 8, 6, of("M", "S"), 10, 7, 6, 4, of("B", "M"), of("M"), 8, 6, of("S"))
top, choice = max(seasons(2))
same(choice, (1, 0, 1, 1, 0))
says("the van, for $# - # - # = #$. So the staff rule costs her # thousand USD", 25, 6, 4, max(seasons(3))[0], max(seasons(3))[0] - top)

# --- Any rule
says("For an entry with $v_i = #$, the number $# - x_i$ is # if $x$ differs there and # if not. For an entry with $v_i = #$", 1, 1, 1, 0, 0)
given(r"\sum_{i: \, v_i = 1} (1 - x_i) + \sum_{i: \, v_i = 0} x_i \ge 1", "tried below")
for n in (2, 3, 4):
    for v in product((0, 1), repeat=n):
        broken = [x for x in product((0, 1), repeat=n) if sum(1 - a if b else a for a, b in zip(x, v)) < 1]
        assert broken == [v]
says(r"only one row is forbidden: $A = #$, $B = #$, $C = #$. The recipe gives $(# - A) + (# - B) + C \ge #$, and that is $C \ge A + B - #$", 1, 1, 0, 1, 1, 1, 1)
says(r"| If $A$, then not $B$ | $A + B \le #$ |", 1)
says(r"| If not $A$, then $B$ | $A + B \ge #$ |", 1)
says(r"| If $A$ and $B$, then $C$ | $C \ge A + B - #$ |", 1)
says(r"$C \le B$, $C \ge A + B - #$ |", 1)
ROWS = list(product((0, 1), repeat=3))
for rule, limits in [
    (lambda a, b, c: not a or b, lambda a, b, c: a <= b),
    (lambda a, b, c: not a or not b, lambda a, b, c: a + b <= 1),
    (lambda a, b, c: a or b, lambda a, b, c: a + b >= 1),
    (lambda a, b, c: not (a and b) or c, lambda a, b, c: c >= a + b - 1),
    (lambda a, b, c: not (a or b) or c, lambda a, b, c: c >= a and c >= b),
    (lambda a, b, c: not (a or b) or c, lambda a, b, c: a + b <= 2 * c),
    (lambda a, b, c: not a or (b and c), lambda a, b, c: a <= b and a <= c),
    (lambda a, b, c: not a or b or c, lambda a, b, c: a <= b + c),
    (lambda a, b, c: c == (a and b), lambda a, b, c: c <= a and c <= b and c >= a + b - 1),
    (lambda a, b, c: c == (a or b), lambda a, b, c: c >= a and c >= b and c <= a + b),
]:
    assert all(bool(rule(*r)) == bool(limits(*r)) for r in ROWS)
says(r"the single limit $A + B \le #C$ is also right", 2)
says("With $A = #$ and $B = #$, the single limit lets $C = #$ pass", 1, 0, 1 / 2)

# --- Big M
says("*if $x$ is more than zero, $z$ must be #.*", 1)
says(r"If $z = #$, then $x \le #$, so nothing is baked. If $z = #$, the limit", 0, 0, 1)
says('We do not need to say "if $z = #$, then $x > #$"', 1, 0)
given("many people type 1,000,000", "an example of a careless number")
says("at least # units, at # USD each, with a fixed cost of # USD", 8, 2, 50)
says(r"With $M = #$, the relaxation uses $z = #$ and pays # of the # USD", 1000, 8 / 1000, 50 * 8 / 1000, 50)
says(r"$a^Tx \le b$ on with $z = #$ and off with $z = #$, write $a^Tx \le b + M(# - z)$. The smallest $M$ that forbids no plan is the largest value of $a^Tx - b$ over all plans that are possible with $z = #$", 1, 0, 1, 0)
says(r"With $z = #$ the limit says $a^Tx - b \le M$", 0)
says("Three depots can deliver # pallets. Opening them costs #, # and # USD, and a pallet costs #, # and # USD", 60, 500, 400, 700, 2, 3, 1)
one = [f + 60 * c for f, c in zip((500, 400, 700), (2, 3, 1))]
says("$# + # = #$, $# + # = #$, and $# + # = #$. The second is the best, for # USD", 500, 120, one[0], 400, 180, one[1], 700, 60, one[2], min(one))
says("The right $M$ is #, because", 60)
given("Now somebody types $10^8$", "the program uses this number")
out = open("../code/binary-decision-variables/huge_m.py.out", encoding="utf-8").read().splitlines()
assert "cost 120.00 switches 0.0000006" in out[3] and "cost 580.00" in out[4]
says("reports a cost of # USD", 120)
given("The switch is $z = 60/10^8 = 0.0000006$", "the output above")
same(60 / 1e8 * 1e7, 6)
says("this tiny number is #, enough", 60)
says("can deliver more than # and replaced", 60)

# --- More switches
says("must make at least # units, and it can make at most #. Otherwise", 50, 200)
says(r"#z \le x \le #z", 50, 200)
says("With $z = #$ both sides are #, so $x = #$. With $z = #$ the limits are # and #", 0, 0, 0, 1, 50, 200)
says(r"The first is $#x_1 + x_2 \le #$ and the second $x_1 + #x_2 \le #$. The amounts are never more than # and #", 2, 10, 3, 12, 10, 9)
says(r"#x_1 + x_2 &\le # + #z \\ x_1 + #x_2 &\le # + #(# - z)", 2, 10, 2 * 10 + 9 - 10, 3, 12, 10 + 3 * 9 - 12, 1)
says("at most $# + # = #$ and $# + # = #$, and so $M$ is $# - # = #$ and $# - # = #$", 20, 9, 29, 10, 27, 37, 29, 10, 19, 37, 12, 25)
says(r"But if $# \le x \le U$, four", 0)
says(r"w &\ge x - U(# - z), & w &\ge #", 1, 0)
says("With $z = #$, the first and the last leave only $w = #$. With $z = #$, the second", 0, 0, 1)
for zz, x in product((0, 1), np.linspace(0, 7, 15)):
    low, high = max(0, x - 7 * (1 - zz)), min(7 * zz, x)
    same([low, high], [zz * x, zz * x])
says(r"Sometimes $z$ must be # exactly if $x \ge #$, for example because a discount starts there. One half is easy: $x \ge #z$. The other half says \"if $z = #$, then $x < #$\"".replace('\\"', '"'), 1, 100, 100, 0, 100)
says(r"$x \le # + (U - #)z$ for whole pieces, or # for", 99, 99, 99.99)
says('"if $z = #$, then this limit holds."', 1)

# --- Ovens
says("a large oven for # trays an hour and a small one for #", 6, 3)
says("let $u_t$ be # if it is on, and $v_t$ be # if", 1, 1)
given(r"v_t \ge u_t - u_{t-1}", "a definition")
says("so $v_t$ will not be # without need", 1)
says("for at least $L = #$ hours after a start", 3)
says("if it starts at $t$, it must be on at $t + #$ and at $t + #$", 1, 2)
given("Suppose that $v_t = 1$ whenever", "the theorem, tried below")
given("and use $v_t = 1$ only for real starts", "the theorem, tried below")
given(r"v_{t-L+1} + \dots + v_t \le u_t", "the theorem, tried below")
says("It cannot be #, because after the first of them the oven stayed on for $L$ hours and could not start again. If it is #, this start was less than $L$ hours ago, so the oven is still on and $u_t = #$", 2, 1, 1)
says("has at least # on the left and # on the right", 1, 0)
for L in (2, 3, 4):
    for u in product((0, 1), repeat=9):
        v = [int(u[t] and (t == 0 or not u[t - 1])) for t in range(9)]
        stays = all(all(u[s:s + L]) for s in range(9) if v[s])
        assert stays == all(sum(v[max(0, t - L + 1):t + 1]) <= u[t] for t in range(9))
says("are at most $# - u$ of the hour before them", 1)
sys.path.append("../code/binary-decision-variables")
source = open("../code/binary-decision-variables/ovens.py").read()
TRAYS = [0, 3, 5, 2, 0, 0, 0, 4, 6, 6, 1, 0]
assert str(TRAYS) in source


def runs(cost, start, stay_on, stay_off):
    for u in product((0, 1), repeat=12):
        begins = [t for t in range(12) if u[t] and (t == 0 or not u[t - 1])]
        if all(all(u[t:t + stay_on]) and not (t and any(u[max(0, t - stay_off):t])) for t in begins):
            yield u, cost * sum(u) + start * len(begins)


def cheapest(large, small):
    small = list(small)
    return min((a + b, u, w) for u, a in large if a <= 260 for w, b in small if a + b <= 260
               and all(6 * x + 3 * y >= d for x, y, d in zip(u, w, TRAYS)))


free = cheapest(runs(20, 30, 1, 1), runs(12, 5, 1, 1))
bound = cheapest(runs(20, 30, 3, 2), runs(12, 5, 2, 1))
says("That costs # USD. With the rules, the large oven alone runs twice, for # and for # hours, and it costs # USD. *So the rules cost # USD a day.*", free[0], 3, 4, bound[0], bound[0] - free[0])
same(bound[1], (0, 1, 1, 1, 0, 0, 0, 1, 1, 1, 1, 0))
same(sum(bound[2]), 0)

# --- Practice
says("by what is true when they are #.*", 1)
says("nobody remembers whether # means", 1)
given("`# Rule 3:", "an example")
says("If a switch comes back as #", 0.0000006)
says("If opening costs nothing, $z = #$ with $x = #$ is", 1, 0)
says('we must order at least # units, and', 100)
says("or A with an amount between # and #.", 0, 100)
says(r"$z_A + z_B \le #$, and $#z_A \le x_A \le Mz_A$", 1, 100)

# --- Exercises
FOUR = list(product((0, 1), repeat=4))
a = [r for r in FOUR if sum(r) <= 2]
every = [r for r in a if r[0] + r[1] <= 1 and r[2] <= r[0] + r[1]]
says("How many of the # combinations", len(FOUR))
says(r"(a) $z_1 + z_2 + z_3 + z_4 \le #$. (b) $z_1 + z_2 \le #$", 2, 1)
says("There is # combination with no supplier, # with one, and # with two. Together #", *(sum(sum(r) == k for r in FOUR) for k in range(3)), len(a))
says("hold: # combination. With one supplier, $z_3$ alone is forbidden by (c), which leaves #", 1, sum(sum(r) == 1 for r in every))
says("Together $# + # + # = #$", 1, 3, sum(sum(r) == 2 for r in every), len(every))
says(r"lies between # and #. Values between # and # are not possible: either $x \le #$ or $x \ge #$", 0, 50, 10, 25, 10, 25)
says("Then show what a careless $M = #$", 1000)
says('Let $z = #$ mean "at most #" and $z = #$ mean "at least #"', 0, 10, 1, 25)
says(r"$x \le # + Mz$. With $z = #$ it must allow #, so $M = #$", 10, 1, 50, 50 - 10)
says(r"$x \ge # - M(# - z)$. With $z = #$ it must allow #, so $M = #$, and the limit becomes $x \ge #z$", 25, 1, 0, 0, 25, 25)
says(r"Check: $z = #$ gives $# \le x \le #$, and $z = #$ gives $# \le x \le #$", 0, 0, 10, 1, 25, 50)
says(r"With $x \le # + #z$ and $x \ge # - #(# - z)$, the forbidden amount $x = #$ is possible with $z = #$", 10, 1000, 25, 1000, 1, 18, 8 / 1000)
assert 18 >= 25 - 1000 * (1 - 0.008)
says(r"$x = #$ needs $z \ge #$. If the switch costs something, that is # times as much", 18, 8 / 40, (8 / 40) / (8 / 1000))
says("Let $w$ be # exactly if both $z_1$ and $z_2$ are #", 1, 1)
says(r"$w \ge z_1 + z_2 - #$ and $w \ge #$", 1, 0)
says(r"| # | # | $w \le #$, $w \ge #$ | # | | # | # | $w \le #$, $w \ge #$ | # | | # | # | $w \le #$, $w \ge #$ | # | | # | # | $w \le #$, $w \ge #$ | # |",
     *(n for p, q in product((0, 1), repeat=2) for n in (p, q, min(p, q), max(0, p + q - 1), p * q)))
says("has # machine hours, and each unit of product A takes # hours. At most # units can be sold", 120, 3, 35)
says("The switch costs # USD. If the best plan makes # units", 1000, 35)
says("and with #?", 1000)
says("$#/# = #$ units, and the market #. Both hold, so $x_A$ is never more than #. That is the smallest $M$. With #, a plan that makes # units", 120, 3, 40, 35, 35, 34, 35)
says("$z_A = #/M$", 35)
says("- $M = #$: $z_A = #$, and it pays the full # USD. - $M = #$: $z_A = #$, and it pays # USD. - $M = #$: $z_A = #$, and it pays # USD",
     35, 1, 1000, 40, 35 / 40, 875, 1000, 0.035, 35)
says(r"A compressor is on ($u_t = #$) or off in each hour. After a start it must stay on for # hours", 1, 3)
given(r"$u_{t+1} \ge v_t$ and $u_{t+2} \ge v_t$", "the limits of the exercise")
says("If $v_t = #$, both limits say that the compressor is on in the next two hours. Together with hour $t$ these are # hours. If $v_t = #$", 1, 3, 0)
given(r"$v_{t-2} + v_{t-1} + v_t \le u_t$", "from the text")
u, v = [0.5, 1, 0.5, 0.5], [0.5, 0.5, 0, 0]
says("| Hour | # | # | # | # | | :--- | ---: | ---: | ---: | ---: | | $u$ | # | # | # | # | | $v$ | # | # | # | # |", 1, 2, 3, 4, *u, *v)
assert all(v[t] >= u[t] - (u[t - 1] if t else 0) for t in range(4)) and all(u[t + k] >= v[t] for t in range(4) for k in (1, 2) if t + k < 4)
says("$u$ grows by # in the first two hours", 0.5)
says("$u$ is never below #", 0.5)
says(r"in hour # the text demands $# + # + # \le #$, which is false", 3, *v[:3], u[2])

# Paying less for more
from scipy.optimize import linprog as _lp, milp as _milp, LinearConstraint as _limit, Bounds as _bounds
_rows = [[1, 1, 0], [0, 1, -100], [0, -1, 500], [-1, 0, -99]]  # each row at least the right side
_plan = _milp([5, 4, 0], constraints=_limit(_rows, [90, 0, 0, -99]), integrality=[1, 1, 1], bounds=_bounds(0, [1e3, 1e3, 1]))
_mix = _lp([5, 4, 0], A_ub=[[-v for v in r] for r in _rows], b_ub=[-90, 0, 0, 99], bounds=[(0, None), (0, None), (0, 1)])
same([_plan.fun, _mix.fun], [400, 360])
says("Rosa needs # bags. A bag costs # USD. From # bags on, *each* bag costs # USD. The mill has # bags", 90, 5, 100, 4, 500), says("bags at # USD and $b$ the bags at # USD. The switch $z$ is # if", 5, 4, 1)
says(r"& #a + #b \\ \text{subject to}\quad & a + b \ge # \\ & #z \le b \le #z \\ & # \le a \le #(# - z)", 5, 4, 90, 100, 500, 0, 99, 1)
says(r"With $z = #$, all bags cost # USD: $# \cdot # = #$. With $z = #$, she must buy #: $# \cdot # = #$. So she buys # bags more than she needs, and saves # USD", 0, 5, 90, 5, 450, 1, 100, 100, 4, 400, 10, 50)
says(r"takes $z = #$. Then $b = #$ is allowed, because $# \cdot # = #$, and the cost is $# \cdot # = #$", 0.18, 90, 500, 0.18, 90, 90, 4, 360), says("When $#n > #$, so for more than # bags", 5, 400, 80)

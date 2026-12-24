import math
import sys
from itertools import combinations, product

import numpy as np
from scipy.optimize import linprog

from book import given, same, says


def relax(c, A, b, **k):
    return linprog(c, A_ub=A, b_ub=b, **k)


out = open("../code/lp-relaxation/two_models.py.out", encoding="utf-8").read().splitlines()[1:]
numbers = [[float(w.strip(",:")) for w in line.split() if w.strip(",:").replace(".", "").isdigit()] for line in out]
ines, paul = numbers
given("from a single linear program, the other needs 175", "the program's output")
says("has # possible sites and # customers. Renting a site costs #, and", 8, 14, 90)
says("customer add up to #. They differ", 1)
says("All # customers together can use at most # shares, so", 14, 14)
says(r"\le #\,y_i", 14)
says("With $y_i = #$, both say that site $i$ serves nobody. With $y_i = #$, neither", 0, 1)
says("Ines has # limits, and Paul has #", ines[0], paul[0])
same([ines[0], paul[0]], [8, 8 * 14])
says("Paul's model has # times as many limits, and one linear program is enough. Ines's needs #. The best plan is the same, of course: #", paul[0] / ines[0], ines[3], paul[2])
same([paul[3], ines[2]], [1, 586])
says('says "maybe #"', ines[1])
says("Paul's says # at once", paul[1])

# --- Relaxations
says("For $#x = #$ with a whole $x$, the relaxation is content with #", 2, 1, 1 / 2)
says(r"it is $(# - #)/# \approx #$ percent, and for Paul #", 586, 354, 586, round(100 * (586 - 354) / 586, 1), 0)
says("over all # customers, and you get $\\sum_j x_{ij} \\le #y_i$", 14, 14)
says(r"Let site # serve one customer completely and nobody else. For Ines, $y_1 = #/# \approx #$ is enough. For Paul, $y_1$ must be #", 1, 1, 14, 1 / 14, 1)
says("a rent of # USD and a capacity of # units, and one customer who needs #. The limit $# \\le #y$ lets the relaxation pay $#/# \\times # = #$ USD. The limit $# \\le #y$ makes it pay #. The first gap is # percent",
     1000, 500, 20, 20, 500, 20, 500, 1000, 40, 20, 20, 1000, 96)
says("the first limit stops at # and the second at #", 1, 3)
says(r"with whole numbers $x \ge #$ and $y \ge #$, under the limit $y \le \sqrt{#}\,x$. The value is never above #, and it is never exactly #, because $\sqrt{#}$ is not", 1, 0, 2, 0, 0, 2)
says(r"Maximize $y - \sqrt{#}\,x$", 2)
says("$x = #$ and $y = #$ give about $#$, and $x = #$ and $y = #$ about $#$", 5, 7, 7 - 5 * math.sqrt(2), 29, 41, 41 - 29 * math.sqrt(2))

# --- Rounding
given("### 1. One", "a heading"), given("### 2. The", "a heading"), given("### 3. Round", "a heading")
given("### 4. Groups", "a heading"), given("### 5. More", "a heading"), given("### 6. Other", "a heading")
A, b = [[2, 2], [-1, 2]], [7, 2]
dots = [p for p in product(range(8), repeat=2) if 2 * sum(p) <= 7 and 2 * p[1] - p[0] <= 2]
same(len(dots), 7)
says("Maximize $x_1 + #x_2$ with whole", 2)
says(r"#x_1 + #x_2 &\le # \\ -x_1 + #x_2 &\le #", 2, 2, 7, 2, 2)
corner = relax([-1, -2], A, b)
given(r"has the best corner $(5/3, 11/6)$ with the value $16/3 \approx 5.33$, and the best dot has 4", "worked out in the next lines")
same([round(v, 9) for v in (*corner.x, -corner.fun)], [round(v, 9) for v in (5 / 3, 11 / 6, 16 / 3)])
same(max(p + 2 * q for p, q in dots), 4)
says(r"Divide the first limit by #: $x_1 + x_2 \le #$. The left side is whole for every plan. So it is at most #: $$ x_1 + x_2 \le #", 2, 3.5, 3, 3)
given(r"Take $\frac{1}{6}$ of the first and $\frac{1}{3}$ of the second", "worked out below")
given(r"since $\frac{2}{6} - \frac{1}{3} = 0$. What remains is $x_2 \le \frac{7}{6} + \frac{2}{3} = \frac{11}{6}$", "worked out below")
given(r"How did we find the factors $\frac{1}{6}$ and $\frac{1}{3}$", "worked out below")
same([round(v, 9) for v in np.array([1 / 6, 1 / 3]) @ np.array(A)], [0, 1])
same(round(7 / 6 + 2 / 3, 9), round(11 / 6, 9))
same([round(-m, 6) for m in relax([0, -1], A, b).ineqlin.marginals], [round(1 / 6, 6), round(1 / 3, 6)])
says(r"$x_2$ is whole, so $$ x_2 \le #", 1)
after = relax([-1, -2], A + [[0, 1], [1, 1]], b + [1, 3])
says("the best corner is $(#, #)$ with the value #", *after.x.round(6), round(-after.fun, 6))
says(r"the best plan is $(#, #)$ and added $x_1 \le #$. The bound is right, and the answer is right. But the plan $(#, #)$ is lost. Next month the prices change, $(#, #)$ becomes", 2, 1, 2, 3, 0, 3, 0)
assert (3, 0) in dots

# --- Groups
says(r"$z_a + z_b \le #$. But", 1)
says("With $z = #$ for each, all three pairs", 0.5)
says(r"z_a + z_b + z_c \le #", 1)
says(r"Let $n \ge #$ things exclude each other in pairs. For whole plans, the limit $z_1 + \dots + z_n \le #$", 3, 1)
given("the sum can be as large as $n/2$", "tried below")
says("If at most one $z_i$ is #, no pair has two. If no pair has two, at most one $z_i$ is #", 1, 1)
says("which is at most #. *The pairs", 1)
says("With $z_i = #$ for all $i$, every pair adds up to #, and the sum is $n/2$, which is more than #", 0.5, 1, 1)
given(r"of all $n(n-1)/2$ pairs. Each $z_i$ appears $n - 1$ times, so $(n - 1)\sum_i z_i \le n(n - 1)/2$", "tried below")
for n in (3, 4, 7, 10):
    pairs = [[int(k in pair) for k in range(n)] for pair in combinations(range(n), 2)]
    same(round(-relax([-1] * n, pairs, [1] * len(pairs), bounds=(0, 1)).fun, 6), n / 2)
says("For # things that exclude each other, the pairs allow a sum of #, and the group allows #. So the # limits", 10, 5, 1, math.comb(10, 2))
given("That sum gives only $n/2$", "from the theorem"), given("and the sum is $n/2$, which", "tried above")

# --- Lots
lots = [line.rsplit(None, 1)[1] for line in open("../code/lp-relaxation/lot_bounds.py.out", encoding="utf-8").read().splitlines()[1:]]
lots = list(map(float, lots))
says("The best plan costs # USD. With a careless $M$ the bound is #. With the best single number for all weeks it is #, and with a good number for each week about #. With shares it is #", 335, lots[0], lots[1], round(lots[2]), lots[3])
WEEKS = [20, 60, 10, 50, 70, 15]
plans = [s for r in range(6) for s in combinations(range(1, 6), r)]
same(min(80 * (len(s) + 1) + sum(d * (t - max(k for k in (0, *s) if k <= t)) for t, d in enumerate(WEEKS)) for s in plans), 335)

# --- Practice
says("Paul's # limits are no problem. With # sites and # customers there are # million", paul[0], 1000, 10000, 1000 * 10000 / 1e6)
says("If all switches are #, a limit adds up too much, or an $M$ is too large. If most are #", 0.04, 0.5)
says(r"From $x_1 + #x_2 \le #$ it does not follow that $x_1 + #x_2 \le #$. The plan $(#, #)$ has exactly #", 0.5, 2.5, 0.5, 2, 2, 1, 2 + 0.5 * 1)
says('"The plan costs #. No plan costs less than #."', 612, 586)
says('"no plan costs less than #"', 354)

# --- Exercises
says("has the best value #, and its relaxation has #", 100, 80)
says("found a plan with # and proved the bound #", 104, 95)
says("is $(# - #)/# = #$ percent", 100, 80, 100, 20)
says(r"$(# - #)/# \approx #$ percent. It does not know the value #. It knows that the best value lies between # and #", 104, 95, 104, round(900 / 104, 1), 100, 95, 104)
says("Minimize $x$ with $#x = #$ and whole $x$. The relaxation has the plan #", 2, 1, 0.5)
says(r"$#x_1 + #x_2 \le #$. Is $x_1 + x_2 \le #$ valid? Is it", 3, 3, 7, 2)
says(r"And is $x_1 + x_2 \le #$ also valid", 2)
says(r"Divide by #: $x_1 + x_2 \le #/# \approx #$. The left side is whole, so it is at most #", 3, 7, 3, 7 / 3, 2)
given("the point $(7/3, 0)$ satisfies", "tried below")
given("The bound was $7/3$, and now it is 2. That is the best value, for example with $(2, 0)$", "tried below")
given("The plan $(2, 1/3)$ is allowed and has the sum $7/3$", "tried below")
same(round(-relax([-1, -1], [[3, 3]], [7]).fun, 9), round(7 / 3, 9))
same(max(p + q for p, q in product(range(4), repeat=2) if 3 * (p + q) <= 7), 2)
assert 3 * 2 + 3 * (1 / 3) <= 7
says("can hold # units. Three customers need # units each", 300, 15)
says(r"$# + # + # = # \le #y$ needs $y \ge #$. The relaxation pays # percent", 15, 15, 15, 45, 300, 0.15, 15)
says(r"$# \le #y$ needs $y = #$, the whole rent", 15, 15, 1)
says("needs $y = #$ only if the warehouse is full. That takes $#/# = #$ customers", 1, 300, 15, 20)
says(r"if $z = #$, then $x = #$, and if $z = #$, then $# \le x \le #$", 0, 0, 1, 0, 35)
says(r"Show that $# \le x \le #z$ with $z \le #$ is", 0, 35, 1)
says(r"the limit $x_1 + x_2 \le #$ need", 35)
says("There is one point at $(#, #)$, and a line from $(#, #)$ to $(#, #)$", 0, 0, 1, 0, 1, 35)
says(r"The limits $x \ge #$, $x \le #z$ and $z \le #$ describe", 0, 35, 1)
says("Each corner has $z = #$ or $z = #$", 0, 1)
says(r"Now $x_1 \le #z_1$, $x_2 \le #z_2$ and $x_1 + x_2 \le #$. Take the point $x_1 = x_2 = #$ with $z_1 = z_2 = #$", 35, 35, 35, 17.5, 0.5)
says("such as a demand $x_1 = #$. Then $x_1 = #$, $z_1 = #$, $x_2 = #$ and $z_2 = #$ are fixed", 17.5, 17.5, 0.5, 17.5, 0.5)
same(round(abs(np.linalg.det([[1, 0, 0, 0], [1, 0, -35, 0], [1, 1, 0, 0], [0, 1, 0, -35]]))), 35 * 35)

# Three bookings for one hall
from scipy.optimize import linprog as _lp
_best = lambda rows: -_lp([-300, -400, -500], A_ub=rows, b_ub=[1] * len(rows), bounds=(0, 1)).fun
same([_best([[1, 1, 0], [1, 0, 1], [0, 1, 1]]), _best([[1, 1, 1]]), _best([[1, 1, 0], [0, 1, 1]])], [600, 500, 800])
says("Anna pays # USD, Ben #, and Cleo #", 300, 400, 500), says("takes Cleo, for #. The pairs allow $z = #$ for each: $# + # + # = #$. With the limit for the group, the relaxation says #", 500, 0.5, 150, 200, 250, 600, 500)
given("Anna wants 17 to 19 o'clock, Ben 18 to 21, and Cleo 20 to 22", "an example"), given("Here, 18:30 gives Anna and Ben, and 20:30 gives", "an example")
says("The plan is again Cleo for #", 500), says("Both together pay #. *The wrong limit cost # USD", 800, 300)

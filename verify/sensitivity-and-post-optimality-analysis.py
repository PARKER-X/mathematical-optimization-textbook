import sys
from fractions import Fraction as F
from itertools import combinations

import numpy as np
from scipy.optimize import linprog

from book import given, same, says

sys.path.append("../code/sensitivity-and-post-optimality-analysis")
from ranges import ranges
from value_curve import corners


def best(c, A, b, goal="max", least=()):
    """Plan and value from HiGHS. The rows named in `least` are limits with >=."""
    sign = -1 if goal == "max" else 1
    A, b = np.array(A, float), np.array(b, float)
    for i in least:
        A[i], b[i] = -A[i], -b[i]
    result = linprog(sign * np.array(c, float), A_ub=A, b_ub=b, method="highs")
    assert result.success, result.message
    return result.x + 0.0, sign * result.fun


C, A = [40, 50], [[2, 1], [1, 2]]


def apex(machining=100, assembly=80, valve=40, pump=50):
    return best([valve, pump], A, [machining, assembly])


# --- The call
plan, profit = apex()
says("# valves and # pumps, for a profit of # USD. It uses all # machining hours and all # assembly hours", plan, profit, 100, 80)
says("for up to # more assembly hours, at # USD per hour", 150, 15)
price = apex(assembly=81)[1] - profit
same(price, 20)
says("what an assembly hour is worth in this plan: # USD. That is more than # USD", price, 15)
says("take all #. Each brings # USD and costs # USD, so that would be # × # = # USD more. Let us check by planning with # assembly hours", 150, 20, 15, 150, 5, 750, 80 + 150)
all_in, rich = apex(assembly=230)
same(all_in, [0, 100])
says("The best plan is then # pumps and no valves, for # USD. That is # USD more than before, and the hours cost # × # = # USD. Only # USD are left of the #", 100, rich, rich - profit, 150, 15, 2250, rich - profit - 2250, 750)
says("take #. Then Apex earns # USD more", 10, 10 * (20 - 15))
says("The price of # USD was right", 20)
says("will be # hours, and # USD more", 120, apex(assembly=200)[1] - 120 * 15 - profit)

# --- What moves
says("$#x_1 + x_2 + s_1 = #$ and $x_1 + #x_2 + s_2 = #$", 2, 100, 2, 80)
third = F(1, 3)
says(r"x_1 &= # - #s_1 + #s_2 \\ x_2 &= # + #s_1 - #s_2 \\ Z &= # - #s_1 - #s_2", 40, 2 * third, third, 20, third, 2 * third, 2600, 10, 20)
for idle in [(0, 0), (3, 0), (0, 3), (2, 5)]:
    point = np.linalg.solve(A, [100 - idle[0], 80 - idle[1]])
    same(point, [40 - 2 / 3 * idle[0] + idle[1] / 3, 20 + idle[0] / 3 - 2 / 3 * idle[1]])
    same(np.dot(C, point), 2600 - 10 * idle[0] - 20 * idle[1])
says("uses $# + d$ hours. In the old equation, with # on the right side", 80, 80)
says("So put $s_1 = #$ and", 0)
says(r"x_1 &= # - #d \\ x_2 &= # + #d \\ Z &= # + #d \end{aligned} $$ With", 40, third, 20, 2 * third, 2600, 20)
says("and the # USD are what is left at the end: $# \\times # - # \\times # = #$", 20, 2 * third, 50, third, 40, 20)
says(r"# - #d \ge # \quad\text{means}\quad d \le #.", 40, third, 0, 120)
says(r"# + #d \ge # \quad\text{means}\quad d \ge #.", 20, 2 * third, 0, -30)
x, y, rights, costs = ranges(np.array([40.0, 50, 0, 0]), np.array([[2.0, 1, 1, 0], [1, 2, 0, 1]]), np.array([100.0, 80]), [0, 1])
same(rights, [(40, 160), (50, 200)])
same(costs[:2], [(25, 100), (20, 80)])
says("So the price of # USD holds from # to # assembly hours", 20, rights[1])
says("Up to # hours, each brings # USD and costs # USD", 120, 20, 15)
says("With # extra hours the plan is # pumps and *no valves*", 120, 100)

# --- The range theorem
for words in [r"$Ax = b$ and $x \ge 0$. The simplex", r"B^{-1}(b + \Delta) \ge 0, $$ then", "Each of them must stay at zero"]:
    given(words, "zeros of the theorem") if any(ch.isdigit() for ch in words) else None
says(r"B &= \begin{bmatrix} # & # \\ # & # \end{bmatrix} \\ B^{-1} &= #\begin{bmatrix} # & # \\ # & # \end{bmatrix}", np.array(A).ravel(), third, 2, -1, -1, 2)
same(np.linalg.inv(A) * 3, [[2, -1], [-1, 2]])
says(r"is $(-#, #)$, the same factors as above. The range is $# \le d \le #$, or # to # hours", third, 2 * third, -30, 120, 50, 200)
says(r"The first column is $(#, -#)$. So $# + #d \ge #$ gives $d \ge #$, and $# - #d \ge #$ gives $d \le #$. The price of # USD holds from # to # machining hours", 2 * third, third, 40, 2 * third, 0, -60, 20, third, 0, 60, 10, 40, 160)
says("had # more casings than it needs. The slack of this row is a basic variable with the value #.", 12, 12)
says("until the # are used up", 12)

# --- The whole curve
says("We know the curve between # and # hours", 50, 200)
says(r"#y_1 + y_2 &\ge # \\ y_1 + #y_2 &\ge # \\ y_1, y_2 &\ge #.", 2, 40, 2, 50, 0)
same(sorted(map(tuple, corners)), [(0, 40), (10, 20), (50, 0)])
says("$(#, #)$, $(#, #)$ and $(#, #)$. So with", 10, 20, 0, 40, 50, 0)
says(r"\min\{\,#b_1 + #b_2,\;\; #b_2,\;\; #b_1\,\}.", 10, 20, 40, 50)
for b1 in range(10, 260, 35):
    for b2 in range(10, 260, 35):
        same(apex(b1, b2)[1], min(10 * b1 + 20 * b2, 40 * b2, 50 * b1))
says("Put in $b_1 = #$: - $#b_2$ is the lowest up to # hours", 100, 40, 50)
says("only valves are made, one per hour. - $# + #b_2$ is the lowest from # to # hours. Both products are made. - $#$ is the lowest from # hours on", 1000, 20, 50, 200, 5000, 200)
same(apex(assembly=30)[0], [30, 0])
says("falls from # USD to # USD and then to #. It never", 40, 20, 0)
for words in [r"subject to $Ax \le b$ and $x \ge 0$, and suppose", r"by $A^T y \ge c$ and $y \ge 0$. It does", r"because $y \ge 0$. If a plan", "$t$ of the first and $1 - t$ of the second", "objectives and a mix of them with the shares $t$ and $1 - t$", "y^1, \\dots, y^K$"]:
    given(words, "zeros and ones of the theorem")
says("what happened to our # USD", 750)

# --- Two prices
says("Suppose Apex has bought the # hours", 120)
at_200 = apex(assembly=200)
says("At exactly # hours the curve has a corner. One hour less costs # USD", 200, at_200[1] - apex(assembly=199)[1])
same(apex(assembly=201)[1], at_200[1])
says(r"$# + # \times # = #$, and so both price lists, $(#, #)$ and $(#, #)$", 1000, 20, 200, 5000, 10, 20, 50, 0)
same(100 * 50 + 200 * 0, 100 * 10 + 200 * 20)
given("For $d > 0$ the minimum takes the smallest $y^k_i$. For $d < 0$ it takes", "zeros of the proof")
says("The solver says # USD at # hours", 20, 200)
says("it is wrong by # USD", 20)


def two(b1, b2):
    return best([3, 2], [[1, 0], [1, 1]], [b1, b2])


says(r"Maximize $#x_1 + #x_2$ subject to $x_1 \le #$, $x_1 + x_2 \le #$ and $x_1, x_2 \ge #$. The best plan is $(#, #)$ with the value #", 3, 2, 4, 4, 0, two(4, 4)[0], two(4, 4)[1])
says("both limits and the axis $x_2 = #$", 0)
says("$x_1$ is already at #, so the extra unit goes to $x_2$. The value rises by #", 4, two(4, 5)[1] - 12)
says("Now $x_1$ can only be #. The value falls by #", two(4, 3)[0][0], 12 - two(4, 3)[1])
says(r"It minimizes $#y_1 + #y_2$ subject to $y_1 + y_2 \ge #$ and $y_2 \ge #$. The points $(#, #)$ and $(#, #)$ both cost #", 4, 4, 3, 2, 1, 2, 0, 3, 12)
says("can be any number from # to #. The theorem picks the ends: # for more, # for less", 2, 3, 2, 3)
says("the smallest $y_1$ is # and the largest is #", 0, 1)
same(two(5, 4)[1], 12)
says("One unit less costs only #, because", 12 - two(3, 4)[1])

# --- Profits
says("so the corner $(#, #)$ stays where it is", 40, 20)
says("Let a valve earn $# + t$. The prices must again satisfy both products exactly: $#y_1 + y_2 = # + t$ and $y_1 + #y_2 = #$", 40, 2, 40, 2, 50)
says(r"y_1 = # + #t, \qquad y_2 = # - #t.", 10, 2 * third, 20, third)
same(np.linalg.solve(np.transpose(A), [43, 50]), [12, 19])
says(r"The first gives $t \ge #$, the second $t \le #$. So a valve can earn anything from # USD to # USD, and the best plan is still # valves and # pumps", -15, 60, costs[0], 40, 20)
same([apex(valve=v)[0][0] for v in (24, 26, 99, 101)], [0, 40, 40, 50])
says("At # USD it is parallel to the assembly limit, and at # USD to the machining limit", 25, 100)
given(r"B^{-1} A_j \le 0. $$ The best value", "zero of the theorem")

says("either # USD or # USD, and both are equally likely. On average that is # USD, as today. Is Apex better or worse off than with # USD", 10, 70, 40, 40)
low, high = apex(valve=10), apex(valve=70)
same(low[0], [0, 40])
same(high[0], [40, 20])
says("With # USD, valves are below their range. The best plan is # pumps and no valves, for # USD. With # USD the plan is the usual one, # valves and # pumps, for # USD. The average is # USD", 10, 40, low[1], 70, 40, 20, high[1], (low[1] + high[1]) / 2)
says("That is # USD *more* than with a certain # USD", (low[1] + high[1]) / 2 - 2600, 40)
says("the average would be # USD", best([(10 + 70) / 2, 50], A, [100, 80])[1])

# --- New product, new limit, new recipe
says("It takes # machining hour and # assembly hour, and earns # USD", 1, 1, 35)
says("At the prices of the plan its hours cost $# + # = #$ USD. It earns # USD more than that. So yes, the first fitting raises the profit by # USD", 10, 20, 30, 5, 5)
says("the valves fall by $# - # = #$ and the pumps by $# - # = #$. The # pumps run out first, after # fittings. The plan is then # valves, no pumps and # fittings, for $# + # = #$ USD. That is $# \\times # = #$ USD more", 2 * third, third, third, 2 * third, third, third, 20, 60, 20, 60, 800, 2100, 2900, 60, 5, 300)
fitted, value = best([40, 50, 35], [[2, 1, 1], [1, 2, 1]], [100, 80])
same(fitted, [20, 0, 60])
same(value, 2900)
same(np.linalg.solve([[2, 1], [1, 1]], [40, 35]), [5, 30])
says("the new prices are # USD and # USD, and at these prices a pump would cost # USD and earn # USD", 5, 30, 5 + 2 * 30, 50)
says(r"only # casings are left, and each pump needs one: $x_2 \le #$", 10, 10)
says("because the plan has # pumps", 20)
cased = best(C, [*A, [0, 1]], [100, 80, 10])
says("to # valves and # pumps, for # USD", cased[0], cased[1])
says("a pump takes # assembly hours instead of #. The plan makes # pumps, so it would save # hours. At # USD each, that is # USD", 1.8, 2, 20, 4, 20, 80)
says("The exact gain is # USD", round(best(C, [[2, 1], [1, 1.8]], [100, 80])[1] - 2600, 2))
assert best(C, [[2, 1], [1, 1.8]], [100, 80])[0][1] > 20

# --- Several changes
says("Suppose # machining hours are added and # assembly hours are lost", 30, 15)
says("add up to at most # percent, the basis holds. This is called the **# percent rule**".replace("**", ""), 100, 100)
says("use $30/60$, which is # percent. The lost assembly hours use $15/30$, another # percent. Together that is # percent", 100 * 30 / 60, 100 * 15 / 30, 100)
given("machining hours use $30/60$", "30 of the 60 hours that are allowed")
given("assembly hours use $15/30$", "15 of the 30 hours that are allowed")
says(r"$# \times # - # \times # = #$ USD. <Theorem", 30, 10, 15, 20, 0)
given('title="The 100 percent rule"', "a name")
for words in [r"with $r_i \ge 0$ and $\sum_i r_i \le 1$", "the vector with 1 in row $i$ and 0 elsewhere", r"Let $r_0 = 1 - \sum_i r_i$", "= r_0\\, b", r"So $B^{-1}(b + \Delta) \ge 0$, and"]:
    given(words, "zeros and ones of the proof")
edge = apex(130, 65)
same(edge[0], [65, 0])
same(edge[1], 2600)
says("the plan at exactly # percent is # valves and no pumps", 100, 65)
says("Add # machining hours *and* # assembly hours. That is # percent. Yet the plan is # valves and # pumps", 60, 120, 200, apex(160, 200)[0])
says("Use the # percent rule or solve again", 100)
says("At most # percent: the basis holds. More than # percent", 100, 100)
says(r"may bring # machining hours and # assembly hours per day. Then ask for the price of the *pattern*: $# \times # + # \times # = #$ USD", 4, 4, 4, 10, 4, 20, 120)
says("with $#$ and $#$ as the direction. Valves and pumps both grow by $#$ per worker", 4, 4, F(4, 3))
same(np.linalg.solve(A, [4, 4]), [4 / 3, 4 / 3])
same(apex(100 + 400, 80 + 400)[1], 2600 + 100 * 120)
says("costs less than # USD per day", 120)

# --- In practice
says("Suppose the # USD of a valve are what is left after all wages have been paid. Then an assembly hour is worth # USD", 40, 20)
says("If the normal wage is # USD, overtime at # USD still pays, because it costs only # USD more", 18, 30, 30 - 18)
assert 30 - 18 < 20 < 30
says("If the # USD are before wages, overtime at # USD is a loss", 40, 30)
given("with 10 percent less demand", "an example of a question")
says("anywhere between # and # USD", 35, 45)
assert costs[0][0] < 35 < 45 < costs[0][1]

# --- In a product
given('"dual value 20.0, allowable increase 120"', "the price and the increase, as a solver prints them")
says("One more hour would bring # USD, for up to # more hours", 20, 120)
says("With all # hours you would make only pumps", 120)
says('"Up to # hours: # USD each. Up to #: # USD each. Beyond that: nothing."', 50, 40, 200, 20)
says("add up to at most # percent. Otherwise compute it", 100)
says("allowed changes add up to at most # percent. - A price", 100)

# --- Exercises
says("a machining hour is worth # USD and an assembly hour # USD", y)
says("earns # USD and takes # machining hours and # assembly hour", 25, 2, 1)
given("1. A new gauge", "the number of the question")
given("2. The warehouse has", "the number of the question")
says("has # square feet that the plan does not use. The landlord offers another # square feet for # USD each", 200, 50, 1)
says(r"$# \times # + # \times # = #$ USD in the present plan, and it earns # USD. Every gauge would lower the profit by # USD, so Apex should not make it. That changes above # USD. At exactly # USD", 2, 10, 1, 20, 40, 25, 15, 40, 40)
says(r"$#y_1 + y_2 \ge #$. The present prices satisfy it, since the left side is #", 2, 25, 40)
says("has the slack #, so", 200)
says("Up to # square feet can be given", 200)

says("offers # machining hours at # USD each, all or nothing. Assembly stays at # hours", 70, 6, 80)
says(r"x_1 &= # + #d \\ x_2 &= # - #d \\ Z &= # + #d. \end{aligned}", 40, 2 * third, 20, third, 2600, 10)
says("reach zero at $d = #$. Up to there an hour is worth # USD. With # machining hours the plan is # valves and no pumps, for # USD, and all # assembly hours", 60, 10, 160, apex(160)[0][0], apex(160)[1], 80)
same(apex(170)[1], 3200)
says("Of the # hours only # are useful. They bring # USD, and all # cost # USD. So the offer is worth accepting, with a gain of # USD. The best number is # hours, with a gain of $# \\times # = #$ USD", 70, 60, 600, 70, 420, 180, 60, 60, 4, 240)
says("With $b_2 = #$ the best profit is the lowest of $#b_1 + #$, $#$ and $#b_1$. At $b_1 = #$ that is # USD", 80, 10, 1600, 3200, 50, 170, 3200)

says("find a change with more than # percent", 100)
says("The allowed increases are # and # hours, so the changes are # and #. The shares are # and # percent. Together they are # percent", 60, 120, 30, 60, 50, 50, 100)
says("The new hours are # and #", 130, 140)
says(r"x_1 &= #(# \times # - #) = # \\ x_2 &= #(-# + # \times #) = #", third, 2, 130, 140, 40, third, 130, 2, 140, 50)
says(r"The profit is $# + # = #$ USD. *With the prices.* $# + # \times # + # \times # = #$ USD", 1600, 2500, 4100, 2600, 30, 10, 60, 20, 4100)
same(apex(130, 140)[1], 4100)
says("Take away # machining hours, which is # percent of the # that are allowed, and add # assembly hours, which is # percent", 40, round(100 * 40 / 60), 60, 60, 50)
says(r"$x_1 = #(# \times # - #)$ is negative", third, 2, 60, 140)
assert 2 * 60 - 140 < 0


def clinic(need=6, free=4):
    return best([200, 300], [[1, 1], [1, 0]], [need, free], "min", [0])


says("needs # nurses. Own nurses cost # USD, and # are free. Agency nurses cost # USD. The best plan is # own nurses and # from the agency, for # USD. Find the price and the range of both numbers, the # and the #", 6, 200, 4, 300, clinic()[0], clinic()[1], 6, 4)
says("#f + #(n - f) = #n - #f.", 200, 300, 300, 100)
same(clinic(9, 3)[1], 300 * 9 - 100 * 3)
says(r"One more nurse costs # USD, because they come from the agency. The basis is feasible while $n - f \ge #$, so the price holds from # nurses upwards without end. Below # nobody from the agency is there, and a nurse less saves only # USD", clinic(7)[1] - 1400, 0, 4, 4, clinic(4)[1] - clinic(3)[1])
says("The price is # USD. One more own nurse *lowers* the cost by # USD", clinic(6, 5)[1] - 1400, 100)
says("from $f = #$ to $f = #$. With more than # free nurses", 0, 6, 6)
same(clinic(6, 7)[1], clinic(6, 6)[1])
says("a bonus of less than # USD", 100)
says("goes up from # to # USD. In the free nurses it goes up from # to #", 200, 300, -100, 0)

says("# USD with # hours, # USD with # hours, and # USD with # hours", 2600, 80, 3000, 100, 3900, 130)
says("with # hours can be, and what is the least that it can be with # hours", 130, 100)
says("From # to # hours the profit rises by # USD, which is # USD per hour. From # to # hours it rises by # USD, which is # USD per hour", 80, 100, 400, 20, 100, 130, 900, 30)
says(r"the average slope after # hours is at most # USD, so the profit with # hours is at most $# + # \times # = #$ USD", 100, 20, 130, 3000, 30, 20, 3600)
says(r"The line rises by # USD in # hours, which is # USD per hour. So with # hours the profit is at least $# + # \times # = #$ USD. The solver that reported # USD", 1300, 50, 26, 100, 2600, 20, 26, 3120, 3000)

# The third message: the plan of 170 and 80 hours: the price holds up to 85 assembly hours
same([apex(170, 80 + k)[1] - apex(170, 79 + k)[1] for k in (1, 5)], [40, 40])
assert apex(170, 86)[1] - apex(170, 85)[1] < 39
says("the hours are worth a lot, but only # of them", 5)

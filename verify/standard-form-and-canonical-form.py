import sys
from fractions import Fraction as F
from itertools import combinations
from math import comb

import numpy as np
from scipy.optimize import linprog

from book import given, same, says

sys.path.append("../code/standard-form-and-canonical-form")
from standard_form import standard_form


def dot(u, v):
    return sum(F(p) * F(q) for p, q in zip(u, v, strict=True))


def solve2(one, two, right):
    """How much of two columns gives the right side, or None if they are dependent."""
    det = F(one[0]) * two[1] - F(two[0]) * one[1]
    if det == 0:
        return None
    return (F(right[0]) * two[1] - F(two[0]) * right[1]) / det, (F(one[0]) * right[1] - F(right[0]) * one[1]) / det


def profit(plan, price=8):
    """Checks the limits of the workshop and gives the value of (valves, pumps, hours in)."""
    valves, pumps, hours = plan
    assert 2 * valves + pumps == 100 + hours and valves + 2 * pumps <= 80 and valves >= 0 and pumps >= 10
    return 40 * valves + 50 * pumps - price * hours


# --- The problem
says("A valve earns # USD and needs # hours of machining and # hour of assembly. A pump earns # USD and needs # hour of machining and # hours of assembly. There are # machining hours and # assembly hours this week.", 40, 2, 1, 50, 1, 2, 100, 80)
says("A customer has ordered # pumps", 10)
says("from the neighbor for # USD each", 8)
says("exactly the # of its own", 100)
says(r"& #x_1 + #x_2 - #z \\ \text{subject to } & #x_1 + x_2 = # + z \\ & x_1 + #x_2 \le # \\ & x_2 \ge # \\ & x_1 \ge #", 40, 50, 8, 2, 100, 2, 80, 10, 0)
says("because # pumps are promised", 10)

# --- The changes
says(r"A limit such as $x_1 + #x_2 \le #$", 2, 80)
says(r"x_1 + #x_2 + s_2 = #, \qquad s_2 \ge #.", 2, 80, 0)
says("set $s_2 = # - x_1 - #x_2$", 80, 2)
says(r"$s_2 \ge #$, then $x_1 + #x_2 = # - s_2 \le #$", 0, 2, 80, 80)
says(r"With $x_1 + #x_2 \ge #$ the left", 2, 4)
says(r"x_1 + #x_2 - e = #, \qquad e \ge #.", 2, 4, 0)
says(r"the equation $x_1 + #x_2 + e = #$ would say that the left side is at most #", 2, 4, 4)
says(r"At least # pumps are needed. One could treat $x_2 \ge #$ as a limit like the others, with a surplus of its own. It is shorter to count from # instead of from zero", 10, 10, 10)
says(r"beyond the first #: $$ x_2 = # + x_2', \qquad x_2' \ge #.", 10, 10, 0)
says(r"becomes $x_1 + #(# + x_2') \le #$, that is, $x_1 + #x_2' \le #$", 2, 10, 80, 2, 80 - 2 * 10)
says("have taken their # hours", 2 * 10)
says("a constant of # USD", 10 * 50)
says("at least # degrees, count the degrees above #", -20, -20)
says(r"For $# \le x_1 \le #$ write $x_1 = # + x_1'$. The lower limit is gone, and the upper one reads $x_1' \le #$, or $x_1' + s = #$", 2, 7, 2, 7 - 2, 7 - 2)
says(r"If $x \le #$, write $x = -x^-$ with $x^- \ge #$", 0, 0)
says(r"z^+ \ge #, \quad z^- \ge #.", 0, 0)
says("The cost $#z$ becomes $#z^+ + #z^-$", -8, -8, 8)
says("The value # can be written as $# - #$, but also as $# - #$: rent # hours in and # out", 30, 30, 0, 37, 7, 37, 7)
same(37 - 7, 30)
says("In our problem $z = #x_1 + x_2 - #$", 2, 100)
says(r"& #x_1 + #x_2 - #z \\ &= #x_1 + #x_2 - #(#x_1 + x_2 - #) \\ &= #x_1 + #x_2 + #.", 40, 50, 8, 40, 50, 8, 2, 100, 40 - 8 * 2, 50 - 8, 8 * 100)
says("a valve now earns # USD minus # hours at # USD, which is # USD, a pump earns # USD, and letting the neighbor have all # hours brings # USD", 40, 2, 8, 24, 42, 100, 800)
says(r"would also say that $#x_1 + x_2 \ge #$", 2, 100)
says("Multiply the equation by #. Then $#x_1 - x_2 = #$ becomes $#x_1 + x_2 = #$", -1, 2, -5, -2, 5)
says(r"$-x_1 - x_2 \le #$ is the same as $x_1 + x_2 \ge #$", -3, 3)
says("report a profit of # USD", -2600)
given(r"| $x \le 0$ |", "the sign of the variable")

# --- The standard form, by hand and by the program
costs, A, b, constant, back = standard_form([40, 50, -8], [([2, 1, -1], "=", 100), ([1, 2, 0], "<=", 80)], [0, 10, None])
same(list(costs), [40, 50, -8, 8, 0])
same([list(row) for row in A], [[2, 1, -1, 1, 0], [1, 2, 0, 0, 1]])
same(list(b), [90, 60])
same(constant, 500)
says(r"With $x_2 = # + x_2'$ the machining equation $#x_1 + x_2 - z = #$ becomes $#x_1 + x_2' - z = #$, and assembly becomes $x_1 + #x_2' \le #$. The constant is # USD", 10, 2, 100, 2, b[0], 2, b[1], constant)
says("the two columns are $#$ and $#$ in machining and $#$ and $#$ in the objective", A[0][2], A[0][3], costs[2], costs[3])
says(r"& # + #x_1 + #x_2' \\ & {} - #z^+ + #z^- \\ \text{s.t.}\ & #x_1 + x_2' - z^+ + z^- = # \\ & x_1 + #x_2' + s_2 = # \\ & x_1, x_2', z^+, z^-, s_2 \ge #", 500, 40, 50, 8, 8, 2, 90, 2, 60, 0)
says("It has # equations and # variables. We do not know", *A.shape)
says(r"Take the point $x_1 = #$, $z^+ = #$ and the rest zero. Both equations hold: $# \times # - # = #$ and $# = #$", 60, 30, 2, 60, 30, 2 * 60 - 30, 60, 60)
same(back([60, 0, 30, 0, 0]), [60, 10, 30])
says("make # valves, no pumps beyond the promised #, and rent # hours in. The value is $# + # - # = #$ USD", 60, 10, 30, 500, 60 * 40, 30 * 8, profit((60, 10, 30)))
says(r"gives $# \times # + # \times # - # \times # = #$ USD as well", 60, 40, 10, 50, 30, 8, profit((60, 10, 30)))
given(r"\text{s.t.} \quad Ax = b, \ \ x \ge 0", "the sign rule of standard form")
given(r"\text{s.t.} \quad Ax \le b, \ \ x \ge 0", "the sign rule of canonical form")

# --- The tankers
flows = np.array([[1, 1, 0, 0], [0, 0, 1, 1], [1, 0, 1, 0], [0, 1, 0, 1]])
says("Tank # holds # tons and tank # holds #, and both must be emptied. Each tanker takes # tons", 1, 100, 2, 80, 90)
says(r"x_{11} + x_{12} &= # \\ x_{21} + x_{22} &= # \\ x_{11} + x_{21} &= # \\ x_{12} + x_{22} &= #", 100, 80, 90, 90)
same(np.linalg.matrix_rank(flows), 3)
same(list(flows[0] + flows[1] - flows[2]), list(flows[3]))
says("the fourth comes out: $# + # - # = #$", 100, 80, 90, 100 + 80 - 90)
says("Now change the # tons of the second tanker to #. The left sides still add up, but the right sides give $# = #$", 90, 95, 100 + 80 - 90, 95)
says("# tons cannot fill # tons", 100 + 80, 90 + 95)
assert linprog([0] * 4, A_eq=flows, b_eq=[100, 80, 90, 95], method="highs").status == 2

# --- All bases
says("Our workshop has # equations for # variables", 2, 5)
says("If we fix # of the # variables, the # equations", 3, 5, 2)
says("had only the limits of # and # hours. With the idle hours $s_1$ and $s_2$ it has # equations and # variables", 100, 80, 2, 4)
says("It has # equations and # variables. There are # ways to choose two columns", 2, 5, comb(5, 2))
names = ["x_1", "x_2'", "z^+", "z^-", "s_2"]
values = []
for one, two in combinations(range(5), 2):
    amounts = solve2([int(v) for v in A[:, one]], [int(v) for v in A[:, two]], [90, 60])
    label = f"| ${names[one]}, {names[two]}$ |"
    if amounts is None:
        assert names[one] == "z^+" and names[two] == "z^-"
        given(f"{label} – | – | no basis |", "no numbers")
        continue
    x = [0] * 5
    x[one], x[two] = amounts
    if min(x) < 0:
        says(f"{label} $(#, #)$ | – | not feasible |", amounts)
        continue
    plan = [x[0], 10 + x[1], x[2] - x[3]]
    values.append(profit(plan))
    says(f"{label} $(#, #)$ | $(#, #, #)$ | # |", amounts, plan, profit(plan))
same(len(values), 5)
says("With $x_2' = z^- = s_2 = #$ the assembly equation is $x_1 = #$. Machining is then $# - z^+ = #$, so $z^+ = #$", 0, 60, 120, 90, 120 - 90)
says("The best of the five feasible rows earns # USD", max(values))
says("make # valves and # pumps, and rent # hours in. So we have", 60, 10, 30)
answer = linprog([-40, -50, 8], A_eq=[[2, 1, -1]], b_eq=[100], A_ub=[[1, 2, 0]], b_ub=[80], bounds=[(0, None), (10, None), (None, None)], method="highs")
same(answer.x, [60, 10, 30])
same(-answer.fun, 2660)
says("The columns of $z^+$ and $z^-$ are $(#, #)$ and $(#, #)$", -1, 0, 1, 0)
says("rent # hours in and # hours out. That settles", 37, 7)
says("A best plan for a workshop with # scarce resources needs no more than # products", 2, 2)
says("Take $x_1 - x_2 = #$ with both variables free", 2)
says("the one with $x_1^+ = #$ and the rest zero", 2)
says(r"a second reason for the condition $x \ge #$", 0)

# --- The theorems: their zeros and ones
for words in [r"with $Ax = b$ and $x \ge 0$ these statements", "*From 1 to 2.*", "with $Aw = 0$, and $w$ is zero", "*From 2 to 3.*", "*From 3 to 1.*",
              r"a direction $w \ne 0$ with $Aw = 0$ that", "with $c^T w > 0$ if there is one. If $c^T w = 0$", r"exists because $w \ne 0$", "happens with $c^T w > 0$", "with the objective $c = 0$"]:
    given(words, "part of the proof")
says("the plan with # USD is optimal", 2660)

# --- The walk
start = [20, 10, 0, 40, 20]
same([dot([int(v) for v in row], start) for row in A], [90, 60])
says("proposes # valves and # pumps. This needs # machining hours, so # go to the neighbor. Assembly has # idle hours. The profit is $# + # + # = #$ USD",
     20, 20, 60, 100 - 60, 80 - 20 - 2 * 20, 800, 1000, 320, profit((20, 20, -40)))
says("$x_1 = #$, $x_2' = #$, $z^- = #$ and $s_2 = #$", 20, 10, 40, 20)
trade = [F(2, 3), F(-1, 3), 0, -1, 0]
same([dot([int(v) for v in row], trade) for row in A], [0, 0])
says("A pump less frees # assembly hours, and that is enough for # valves more. This swap takes # machining hours and gives # back, so it needs # hours", 2, 2, 2 * 2, 1, 2 * 2 - 1)
says("and make # of a valve more and # of a pump less. Assembly then needs $# - # = #$ hours more, and machining $# - # = #$ hour more. The trade changes the profit by $# - # - # = #$ USD",
     F(2, 3), F(1, 3), F(2, 3), 2 * F(1, 3), 0, F(4, 3), F(1, 3), 1, F(80, 3), F(50, 3), 8, dot(trade, [40, 50, -8, 8, 0]))
says("The extra pumps last for # trades, the hours for #. After # trades there are # valves, only the # promised pumps, and # hours still rented out. The profit is # USD",
     10 / F(1, 3), 40, 30, 20 + 30 * F(2, 3), 10, 40 - 30, profit((40, 10, -10)))
same(2120 + 30 * 2, 2180)
says("needs # machining hours, which we take back, and # idle assembly hour. It brings $# - # = #$ USD. The hours last for # valves. Now there are # valves and # pumps, nothing is rented out, and # assembly hours are idle. The profit is $# + # = #$ USD",
     2, 1, 40, 2 * 8, 24, F(10, 2), 45, 10, 80 - 45 - 20, 2180, 5 * 24, profit((45, 10, 0)))

# --- How many
says("there are $#m$ columns", 2)
for m in (2, 10, 20):
    says(f"| {m} | # |", comb(2 * m, m))
    given(f"| {m} |", "a size to try")
says("| about $#$ |", comb(100, 50))
given("| 50 | about", "a size to try")
given("the row with 20 takes more than two minutes, and the row with 50 takes", "sizes from the table")
assert 120 < comb(40, 20) / 1e9 < 180
says("takes about $#$ years", comb(100, 50) / 1e9 / (365.25 * 24 * 3600))

# --- A little of everything
says(r"Maximize $#x_1 - x_2$ subject to $x_1 + x_2 \ge #$ and $x_1 \le #$, where $x_1 \ge #$", 2, 3, 5, 0)
says(r"& #x_1 - x_2^+ + x_2^- \\ \text{subject to } & x_1 + x_2^+ - x_2^- - e_1 = # \\ & x_1 + s_2 = # \\ & x_1, x_2^+, x_2^-, e_1, s_2 \ge #", 2, 3, 5, 0)
mixed = linprog([-2, 1], A_ub=[[-1, -1], [1, 0]], b_ub=[-3, 5], bounds=[(0, None), (None, None)], method="highs")
same(mixed.x, [5, -2])
says("gives $x_1 = #$ and $x_2^- = #$, with the value $# + # = #$. In the original variables this is $x_1 = #$ and $x_2 = #$", 5, 2, 10, 2, -mixed.fun, mixed.x)
says(r"with $x_2 \ge # - x_1$ the objective is at most $#x_1 - (# - x_1) = #x_1 - #$, and with $x_1 \le #$ that is at most #", 3, 2, 3, 3, 3, 5, 3 * 5 - 3)
wrong = linprog([-2, 1], A_ub=[[-1, -1], [1, 0]], b_ub=[-3, 5], method="highs")
same(wrong.x, [5, 0])
says(r"assumes $x_2 \ge #$, the best plan is $x_1 = #$ and $x_2 = #$ with the value #", 0, 5, 0, -wrong.fun)

# --- The forgotten sign
says("goes up to # USD per hour", 12)
says("earns # USD. The second makes only pumps, # of them, lets the neighbor have # hours and earns # USD. The difference of # USD",
     profit((40, 20, 0), 12), 40, 60, profit((0, 40, -60), 12), profit((0, 40, -60), 12) - profit((40, 20, 0), 12))


def two_prices(buy, sell):
    return linprog([-40, -50, buy, -sell], A_eq=[[2, 1, -1, 1]], b_eq=[100], A_ub=[[1, 2, 0, 0]], b_ub=[80], bounds=[(0, None), (10, None), (0, None), (0, None)], method="highs")


fair = two_prices(8, 5)
same(fair.x, [60, 10, 30, 0])
says("Renting in costs # USD, and renting out brings only # USD. Then the objective has $#z^+ + #z^-$", 8, 5, -8, 5)
says("still to rent # hours in, for # USD", 30, -fair.fun)
says("turns the # into a #. Rent one hour in for # USD and pass it on for # USD", 5, 9, 8, 9)
says("Each round earns # USD", 9 - 8)
assert two_prices(8, 9).status in (3, 4), two_prices(8, 9).message
says("it finds the direction $z^+ = z^- = #$", 1)
says("With two equal costs of #, for instance", 1)
says("the solver reports # USD instead of # USD, and somebody will find the missing #", 2660 - 500, 2660, 500)

# --- In practice and in a product
says("with # products and # limits, finds", 2, 2)
given("of what column 3 was", "an example of a column")
says("multiplied by # changes", -1)
given("such as \"row 2 is infeasible\"", "an example of a message")
says("assembly has # hours, and", 80)
says("Make # valves and the # promised pumps, and rent # machining hours from your neighbor. This earns # USD, which is # USD more", 60, 10, 30, 2660, 2660 - profit((40, 20, 0)))
says("and no #.", 2660 - 500)

# --- Exercises
says("A model has # variables. Three are zero or more, and one is free. It has # limits with $\\le$ and # with $\\ge$", 4, 2, 1)
says("known to be at least #?", -50)
says("The limits need # slacks and # surplus. Together that is $# + # + # + # = #$ variables. There are # limits, so there are # equations", 2, 1, 3, 2, 2, 1, 8, 3, 3)
says("at least #, write it as # plus a new variable", -50, -50)
says("and there are # variables", 7)

says(r"maximizing $#x_1 + #x_2$ subject to $x_1 \le #$, $#x_2 \le #$ and $x_1, x_2 \ge #$", 3, 5, 4, 2, 12, 0)
says(r"c = \begin{bmatrix} # \\ # \\ # \\ # \end{bmatrix}, \quad A = \begin{bmatrix} # & # & # & # \\ # & # & # & # \end{bmatrix}, \quad b = \begin{bmatrix} # \\ # \end{bmatrix}.",
     -3, -5, 0, 0, 1, 0, 1, 0, 0, 2, 0, 1, 4, 12)
says("There are # ways to choose two columns. The choice $x_1, s_1$ is no basis, because both columns are multiples of $(#, #)$", comb(4, 2), 1, 0)
for label, plan in [("s_1, s_2", (0, 0)), ("x_1, s_2", (4, 0)), ("x_2, s_1", (0, 6)), ("x_1, x_2", (4, 6))]:
    says(f"| ${label}$ | $(#, #)$ | # |", plan, -3 * plan[0] - 5 * plan[1])
same(linprog([-3, -5], A_ub=[[1, 0], [0, 2]], b_ub=[4, 12], method="highs").fun, -42)
says("the smallest value is #. The maximum of the original problem is #", -42, 42)

says(r"Minimize $#x_1 + x_2 + #x_3$ subject to $x_1 + x_2 + x_3 = #$ and $x_2 - x_3 \le #$, where $x_2, x_3 \ge #$", 4, 2, 10, 3, 0)
says("The equation gives $x_1 = # - x_2 - x_3$", 10)
says("#(# - x_2 - x_3) + x_2 + #x_3 = # - #x_2 - #x_3.", 4, 10, 2, 40, 3, 2)
says(r"minimize $# - #x_2 - #x_3$ subject to $x_2 - x_3 \le #$ and $x_2, x_3 \ge #$", 40, 3, 2, 3, 0)
says("and $x_1 = # - x_2 - x_3$ goes to minus infinity", 10)
says(r"If $x_1 \ge #$ is required", 0)
says(r"as the limit $x_2 + x_3 \le #$", 10)
kept = linprog([4, 1, 2], A_eq=[[1, 1, 1]], b_eq=[10], A_ub=[[0, 1, -1]], b_ub=[3], method="highs")
same(kept.x, [0, 6.5, 3.5])
says("tight at $x_2 = #$ and $x_3 = #$, with the cost $# - # - # = #$", 6.5, 3.5, 40, 3 * 6.5, 2 * 3.5, kept.fun)
says("write $#x_2 + #x_3$ as # times $x_2 + x_3$ plus # times $x_2 - x_3$. That is at most $# + # = #$, and $# - # = #$", 3, 2, 2.5, 0.5, 25, 1.5, 26.5, 40, 26.5, 13.5)
assert linprog([4, 1, 2], A_eq=[[1, 1, 1]], b_eq=[10], A_ub=[[0, 1, -1]], b_ub=[3], bounds=[(None, None), (0, None), (0, None)], method="highs").status in (3, 4)

says(r"the region $x_1 + x_2 + x_3 = #$, $x_1 - x_2 = #$, $x \ge #$: the points $(#, #, #)$, $(#, #, #)$ and $(#, #, #)$", 6, 0, 0, 3, 3, 0, 0, 0, 6, 2, 2, 2)
says("The columns are $(#, #)$, $(#, #)$ and $(#, #)$", 1, 1, 1, -1, 1, 0)
says("In $(#, #, #)$ these are $(#, #)$ and $(#, #)$", 3, 3, 0, 1, 1, 1, -1)
says("In $(#, #, #)$ there is only $(#, #)$", 0, 0, 6, 1, 0)
says("fewer than # positive variables", 2)
says("In $(#, #, #)$ there are three columns with two entries each. They must be dependent: $(#, #) + (#, #) - #(#, #) = (#, #)$", 2, 2, 2, 1, 1, 1, -1, 2, 1, 0, 0, 0)
says("direction $w = (#, #, #)$. One step each way leads to $(#, #, #)$ and $(#, #, #)$. Both are feasible, and $(#, #, #)$ is halfway", 1, 1, -2, 3, 3, 0, 1, 1, 4, 2, 2, 2)

says("A mill can make # kinds of paper on # machines", 200, 5)
says("a best plan with at most # kinds of paper", 5)
says("insists on at least # different kinds", 20)
says("the problem has # equations and # variables", 5, 200 + 5)
says("It has at most # basic variables, and the others are zero. So at most # variables are positive, slacks included, and so at most # kinds", 5, 5, 5)
says("If it means that # given kinds", 20)
says("The # equations stay, and at most # kinds are made", 5, 5)
says("If it means \"any # kinds, but at least #\"", 20, 20)

says("For example, $(#, #)$ and $(#, #)$ are independent", 2, 1, 1, 2)
says("The columns $(#, #)$, $(#, #)$ and $(#, #)$ are not, because the third is the sum of the first two", 2, 1, 1, 2, 2 + 1, 1 + 2)

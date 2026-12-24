import math
import sys
from itertools import product

import numpy as np
from scipy.optimize import linprog

from book import given, same, says

sys.path.append("../code/geometry-of-optimization")
from corners import BLOCK, corners

# --- The block
says("It can make at most # of each. That is a block with sides of length #. And there is storage for only # in total: $x_1 + x_2 + x_3 \\le #$", 4, 4, 9, 9)
given("With 300 products nobody can see anything", "a size")
given("For 300 dimensions we need words", "a size")

# --- Direction and distance
given(r"for a vector $a \ne 0$ and a number $b$", "a condition")
says("$a^T(x - y) = b - b = #$", 0)
rng = np.random.default_rng(1)
for _ in range(20):
    a, p, b = rng.normal(size=3), rng.normal(size=3), rng.normal()
    foot = p + (b - a @ p) / (a @ a) * a
    assert math.isclose(a @ foot, b, abs_tol=1e-9) and math.isclose(np.linalg.norm(foot - p), abs(b - a @ p) / np.linalg.norm(a))
says(r"For $#x_1 + #x_2 \le #$, the vector is (#, #), with length #. The origin has the distance $#/# = #$ from the line. The point (#, #) has $|# - #|/# = #$", 3, 4, 10, 3, 4, math.hypot(3, 4), 10, 5, 10 / 5, 1, 1, 10, 3 + 4, 5, abs(10 - 7) / 5)
says("Two limits may both have a slack of #", 10)
says(r"Conditions such as $x \ge #$ are cuts", 0)
says(r"with $\lambda$ between # and #", 0, 1)
says("is $\\lambda x + (# - \\lambda)y$ with $\\lambda$", 1)
says(r"a^T(\lambda x + (# - \lambda)y) \\ & \quad = \lambda a^Tx + (# - \lambda)a^Ty \\ & \quad \le \lambda b + (# - \lambda)b = b", 1, 1, 1)
says("The point $\\lambda x + (# - \\lambda)y$ has a simple", 1)

says("*make none, or at least #*. Somebody writes $x \\ge #$", 10, 0)
says("The plans $x = #$ and $x = #$ are both allowed. The point halfway between them is $x = #$", 0, 10, (0 + 10) / 2)
given("something like $x = 3$. If you write $x \\ge 10$", "an example of a forbidden amount")
says("A second variable that is # or #", 0, 1)

# --- Mixtures
says(r"With # days of the first plan and # of the second, $\lambda$ is $#$", 3, 1, 3 / 4)
says("the weights add up to #. All convex", 1)
triangle = np.array([[0, 0], [4, 0], [0, 4]])
w = np.array([0.25, 0.5, 0.25])
gain = triangle @ [3, 2]
says("are (#, #), (#, #) and (#, #). Mix them with the weights #, # and #. The result is (#, #)", *triangle.flat, *w, *(w @ triangle))
says("Let the profit be $#x_1 + #x_2$. At the corners it is #, # and #. At the mixture it is $# + # = #$. But you can also get this number without the point: $# \\times # + # \\times # + # \\times # = #$",
     3, 2, *gain, 6, 2, w @ triangle @ [3, 2], 0.25, 0, 0.5, 12, 0.25, 8, w @ gain)
says("can earn more than #", max(gain))

# --- Corners
says("*From # to #.* Suppose the tight limits do not contain $n$ independent ones. Then some direction $d \\ne #$ has $a_i^Td = #$", 1, 2, 0, 0)
given("*From 2 to 3.*", "numbers of the descriptions")
given("*From 3 to 1.*", "numbers of the descriptions")
found = corners(BLOCK)
says("It finds # corners. The block had #. The cut removed one of them, (#, #, #), and made three new ones", len(found), len(corners(BLOCK[:-1])), 4, 4, 4)
same(len(set(found) - set(corners(BLOCK[:-1]))), 3)
says("every variable lies between # and #. Each corner is a list of zeros and ones. In the plane there are #, in space #, and with $n$ variables $#^n$. With # variables, that is more than a billion corners, although there are only # limits", 0, 1, 2**2, 2**3, 2, 30, 2 * 30)
assert 1e9 < 2**30 < 1.1e9
says("A face of dimension # is a corner, and one of dimension # is", 0, 1)

# --- Without end
says('"At least # of these two products', 2)
says(r"is a vector $d \ne #$ such that", 0)
says(r"these are the $d \ne #$ with $Ad \le #$", 0, 0)
says(r"Why is it $Ad \le #$", 0)
says("as the cube showed: # cuts, or a billion corners", 60)
says(r"If some direction had $c^Td_j > #$, we could walk along it forever and the profit would grow without end. Otherwise $c^Td_j \le #$", 0, 0)

free = [(None, None)] * 2
line = linprog([1, 1], A_ub=[[-1, -1]], b_ub=[-1], bounds=free)
says(r"with the single limit $x_1 + x_2 \ge #$. The variables", 1)
says("The value cannot fall below #, and it is # for every point of the line $x_1 + x_2 = #$", line.fun, line.fun, 1)
says("(#, #) is halfway between (#, #) and (#, $#$)", 1, 0, 0, 1, 2, -1)
assert linprog([1, 0], A_ub=[[-1, -1]], b_ub=[-1], bounds=free).status == 3
says("($#$, #), ($#$, #) and so on", -5, 1 + 5, -50, 1 + 50)
says("although the answer is #", line.fun)

# --- With a library
rng = np.random.default_rng(0)
from scipy.spatial import ConvexHull
hulls = [len(ConvexHull(rng.random((1000, d))).vertices) for d in (2, 3, 6)]
says("if you have # plans", 1000)
says("only # of the # random plans are corners of the hull", hulls[0], 1000)
assert 0.45 < hulls[2] / 1000 < 0.5

# --- Practice
says('"At most # hours" is no limit if a week has #', 500, 7 * 24)
given("between 99.99 and 100.01", "an example of a narrow range")
says("many of them are usually $x_j = #$", 0)
given('"Why do we make nothing of product 7?"', "a name")
says(r"Not without limits like $x \ge #$", 0)
given("With 300 products it has 300 or more", "each corner has at least as many neighbors as there are variables")
given("not as a table of 2,000 rows", "an example of a size")
says("conditions of the kind $x_j = #$", 0)
given('"Room for 12 more orders" says more than "slack 37.5"', "example sentences")
given("or within 1 percent", "an example")
says("the profit is at least # percent of the best", 100 - 1)

# --- Exercises
says("Take the line $#x_1 + #x_2 = #$. Give an arrow of length #", 3, 4, 10, 1)
says("How far is the point (#, #) from it", 4, 2)
says(r"The coefficients (#, #) have the length $\sqrt{# + #} = #$. Divide by it: (#, #)", 3, 4, 9, 16, 5, 3 / 5, 4 / 5)
says("are (#, #) and ($#$, #). The way from the second to the first is (#, $#$), and $# \\times # - # \\times # = #$", 2, 1, -2, 4, 2 + 2, 1 - 4, 0.6, 4, 0.8, 3, 0)
same([3 * 2 + 4 * 1, 3 * -2 + 4 * 4, round(0.6 * 4 - 0.8 * 3, 9)], [10, 10, 0])
says("For (#, #), the left side is $# + # = #$. The distance is $|# - #|/# = #$. The value is larger than #", 4, 2, 12, 8, 3 * 4 + 4 * 2, 10, 20, 5, 10 / 5, 10)
says(r"The limit $#x_1 + #x_2 \le #$ cuts it away", 3, 4, 10)
says(r"Does the point (#, #) satisfy $#x_1 - x_2 \le #$", 2, 3, 4, 5)
says(r"$# \times # - # = #$, so the limit holds with equality", 4, 2, 3, 4 * 2 - 3)
says("The slack is #", 5 - 5)
says("The arrow (#, $#$)", 4, -1)

square = [((-1, 0), 0), ((1, 0), 4), ((0, -1), 0), ((0, 1), 4)]
assert (4, 4) in corners(square) and not {(2, 2), (4, 2)} & set(corners(square))
says(r"given by $# \le x_1 \le #$ and $# \le x_2 \le #$", 0, 4, 0, 4)
says("decide whether (#, #), (#, #) and (#, #) are corners", 2, 2, 4, 2, 4, 4)
says("(#, #) is halfway between (#, #) and (#, #). (#, #) is halfway between (#, #) and (#, #). For (#, #) there are no such points: both would need $x_1 = #$ and $x_2 = #$, since neither coordinate can be larger than # and the average must be #",
     2, 2, 0, 2, 4, 2, 4, 2, 4, 0, 4, 4, 4, 4, 4, 4, 4, 4)
says(r"At (#, #) there are none. At (#, #) there is one, $x_1 \le #$. At (#, #) there are two, with the coefficients (#, #) and (#, #)", 2, 2, 4, 2, 4, 4, 4, 1, 0, 0, 1)
says("With the profits (#, #), the point (#, #) earns #, and every other point earns less. The point (#, #) can be best, with the profits (#, #)", 1, 1, 4, 4, 8, 4, 2, 1, 0)
says("The point (#, #) is best only when", 2, 2)
says("So only (#, #) is a corner. (#, #) lies on an edge, and (#, #) inside", 4, 4, 4, 2, 2, 2)
says("Four plans are (#, #), (#, #), (#, #) and (#, #)", 0, 0, 4, 0, 0, 4, 1, 1)
u = np.linalg.solve(np.vstack([triangle.T, np.ones(3)]), [1, 1, 1])
says(r"that give (#, #). The first coordinate needs $#\lambda_2 = #$ and the second $#\lambda_3 = #$. So both are #, and # is left for (#, #). No weight is negative, and they add up to #", 1, 1, 4, 1, 4, 1, u[1], u[0], 0, 0, 1)
says("triangle with the corners (#, #), (#, #) and (#, #), and (#, #) is inside", 0, 0, 4, 0, 0, 4, 1, 1)
says("the plan (#, #) earns half", 1, 1)

last = linprog([-3, -2], A_ub=[[1, 1]], b_ub=[4])
says(r"Maximize $#x_1 + #x_2$ with $x_1 + x_2 \le #$ and $x_1, x_2 \ge #$", 3, 2, 4, 0)
says("The corners are (#, #), (#, #) and (#, #), with the profits #, # and #. So (#, #) is best, and the supporting line is $#x_1 + #x_2 = #$", *triangle.flat, *gain, *last.x, 3, 2, -last.fun)
says(r"we need $#x_1 + #x_2 \le #$ for all allowed plans. The limits are $x_1 + x_2 \le #$, $-x_1 \le #$ and $-x_2 \le #$", 3, 2, 12, 4, 0, 0)
says(r"& #(x_1 + x_2) - x_2 \\ & \quad = #x_1 + #x_2 \le # \times # + # = #", 3, 3, 2, 3, 4, 0, 12)
says("nothing beats #, without any picture. The weight # of the first limit is its shadow price: one more unit of the resource brings # more. The weight # of $x_2 \\ge #$ says that forcing in one unit of the second product would cost #. The other weight is zero, since $x_1 \\ge #$",
     12, 3, -last.ineqlin.marginals[0], last.lower.marginals[1], 0, 1, 0)

from fractions import Fraction as F
from itertools import combinations

import numpy as np
from scipy.optimize import linprog

from book import given, same, says


def dot(u, v):
    return sum(F(p) * F(q) for p, q in zip(u, v, strict=True))


def solve2(rows, right):
    """Two equations with two unknowns, exactly."""
    (a, b), (c, d) = [[F(v) for v in row] for row in rows]
    det = a * d - b * c
    return (F(right[0]) * d - b * F(right[1])) / det, (a * F(right[1]) - F(right[0]) * c) / det


def add(multipliers, rows):
    """The sum of rows, each times its multiplier."""
    return [dot(multipliers, column) for column in zip(*rows)]


def best(c, A, b):
    answer = linprog([-v for v in c], A_ub=A, b_ub=b, method="highs")
    return answer


# --- The workshop and its ceilings
c, A, b = [40, 50], [[2, 1], [1, 2]], [100, 80]
says("A valve earns # USD and needs # hours of machining and # hour of assembly. A pump earns # USD and needs # hour of machining and # hours of assembly. This week there are # machining hours and # assembly hours. The plan is to make # valves and # pumps, for # USD.",
     c[0], A[0][0], A[1][0], c[1], A[0][1], A[1][1], b, 40, 20, dot(c, [40, 20]))
answer = best(c, A, b)
same(answer.x, [40, 20])
says("alone: $x_1 + 2x_2 \\le #$. It is true for every plan that can be carried out. So it stays true if we multiply it by #:", b[1], 40)
given("x_1 + 2x_2 \\le 80", "the assembly limit, as given")
says("$$ #x_1 + #x_2 \\le #. $$", add([0, 40], A), dot([0, 40], b))
says("with the profit, $#x_1 + #x_2$", c)
says("no plan earns more than # USD. One line", dot([0, 40], b))
says("The number # is a ceiling", dot([0, 40], b))
says("Take the machining limit # times and the assembly limit # times, and add them:", 10, 25)
says(r"#x_1 + #x_2 &\le # \\ #x_1 + #x_2 &\le # \\", [[10 * v for v in A[0]], 10 * b[0], [25 * v for v in A[1]], 25 * b[1]])
says(r"#x_1 + #x_2 &\le # \end{aligned}", add([10, 25], A), dot([10, 25], b))
says("so # USD is a ceiling too", dot([10, 25], b))
says("The factors # and # are larger", add([10, 25], A))
says("Now take the machining limit # times and the assembly limit # times:", 10, 20)
says(r"#x_1 + #x_2 &\le # \times # + # \times # \\ &= #.", add([10, 20], A), 10, 100, 20, 80, dot([10, 20], b))
says("no plan earns more than # USD, and our plan", dot([10, 20], b))
says("Where did the # and the # come from?", 10, 20)

# --- The dual
says(r"(#y_1 + y_2)\,x_1 + (y_1 + #y_2)\,x_2 \\ & \quad \le #y_1 + #y_2.", A[0][0], A[1][1], b)
says(r"For the valve that means $#y_1 + y_2 \ge #$, and for the pump $y_1 + #y_2 \ge #$", A[0][0], c[0], A[1][1], c[1])
given("y_1, y_2 \\ge 0", "prices of zero or more")
says(r"\text{minimize } & #y_1 + #y_2 \\ \text{subject to } & #y_1 + y_2 \ge # \\ & y_1 + #y_2 \ge # \\", b, A[0][0], c[0], A[1][1], c[1])
says("A valve needs # machining hours and # assembly hour. If the rent for these hours, $#y_1 + y_2$, is less than # USD", A[0][0], A[1][0], A[0][0], c[0])
says("must bring in at least # USD", c[1])
says("all hours together cost $#y_1 + #y_2$", b)
says("The optimal prices are # USD and # USD. A valve then costs # × # + # × # = # USD in hours, and a pump # × # + # × # = # USD",
     10, 20, 2, 10, 1, 20, dot([2, 1], [10, 20]), 1, 10, 2, 20, dot([1, 2], [10, 20]))
dual = linprog(b, A_ub=-np.array(A).T, b_ub=[-40, -50], method="highs")
same(dual.x, [10, 20])
same(dual.fun, 2600)

# --- Weak duality
says("With # valves and # pumps for # USD and the prices # USD and # USD, you know that at most # USD are missing, because the bill is # USD",
     30, 20, dot(c, [30, 20]), 10, 25, dot([10, 25], b) - dot(c, [30, 20]), dot([10, 25], b))
assert all(dot(row, [30, 20]) <= limit for row, limit in zip(A, b))
says("change from # to some other number", b[0])
says("So the prices # and # are still allowed", 10, 20)
says(r"\text{profit} \le #h_1 + #h_2", 10, 20)
more = best(c, A, [130, 80])
says("With # machining hours the ceiling is # USD, and # valves and # pumps reach it. So the # extra hours were worth # USD each",
     130, dot([10, 20], [130, 80]), solve2(A, [130, 80]), 30, F(dot([10, 20], [130, 80]) - 2600, 30))
same(-more.fun, 2900)
most = best(c, A, [200, 80])
says("With # machining hours the ceiling is # USD, but now it is too high. The best that can be done is # valves for # USD",
     200, dot([10, 20], [200, 80]), 80, -most.fun)
same(most.x, [80, 0])

# --- One of each kind
says(r"\text{minimize } & #x_1 + #x_2 \\ \text{subject to } & x_1 + x_2 \ge # \\ & #x_1 - x_2 = # \\", 2, 3, 4, 2, 1)
given("& x_1 \\ge 0, \\quad x_2 \\text{ any number}", "the signs of the variables")
says(r"(y_1 + #y_2)\,x_1 + (y_1 - y_2)\,x_2 \ge #y_1 + y_2.", 2, 4)
says("so its factor may be at most #. The variable $x_2$ may be anything, so its factor must be exactly #", 2, 3)
says(r"\text{maximize } & #y_1 + y_2 \\ \text{subject to } & y_1 + #y_2 \le # \\ & y_1 - y_2 = # \\", 4, 2, 2, 3)
given("& y_1 \\ge 0, \\quad y_2 \\text{ any number} \\end{aligned}", "the signs of the prices")
y1 = F(2 + 2 * 3, 1 + 2)
y2 = y1 - 3
says(r"The equation gives $y_2 = y_1 - #$, and the first limit becomes $#y_1 \le #$. So the highest floor has $y_1 = #$ and $y_2 = #$, with the value $# - # = #$.",
     3, 1 + 2, 2 + 2 * 3, y1, y2, 4 * y1, -y2, 4 * y1 + y2)
x1 = F(4 + 1, 1 + 2)
x2 = 2 * x1 - 1
says(r"the equation gives $x_2 = #x_1 - #$. The first limit becomes $#x_1 \ge #$, and the cost is $#x_1 - #$. So $x_1 = #$, $x_2 = #$, and the cost is $# - # = #$.",
     2, 1, 3, 5, 2 + 3 * 2, 3, x1, x2, 8 * x1, 3, 8 * x1 - 3)
mixed = linprog([2, 3], A_ub=[[-1, -1]], b_ub=[-4], A_eq=[[2, -1]], b_eq=[1], bounds=[(0, None), (None, None)], method="highs")
same(mixed.fun, 4 * y1 + y2)
same(mixed.x, [x1, x2])

# --- The six bases
columns = {"x_1": (2, 1), "x_2": (1, 2), "s_1": (1, 0), "s_2": (0, 1)}
profit = {"x_1": 40, "x_2": 50, "s_1": 0, "s_2": 0}
found = 0
for one, two in [("s_1", "s_2"), ("s_1", "x_2"), ("x_1", "s_2"), ("x_1", "x_2"), ("x_1", "s_1"), ("x_2", "s_2")]:
    B = [columns[one], columns[two]]
    amounts = dict(zip((one, two), solve2(list(zip(*B)), b)))
    prices = solve2(B, [profit[one], profit[two]])
    plan = [amounts.get(name, F(0)) for name in ("x_1", "x_2")]
    same(dot(c, plan), dot(b, prices))
    fits = "possible" if min(amounts.values()) >= 0 else "not possible"
    allowed = "allowed" if min(prices) >= 0 and all(dot(column, prices) >= p for column, p in zip(zip(*A), c)) else "too low"
    says(f"| ${one}, {two}$ | $(#, #)$ | $(#, #)$ | # | {fits} | {allowed} |", plan, prices, dot(c, plan))
    found += 1
assert found == len(list(combinations(columns, 2)))
says("Below # USD the plans can be carried out, but some product beats the prices. Above # USD", 2600, 2600)

# --- Contradictions
order = [30, 30]
says("at least # valves and # pumps this week. Machining is no problem. Assembly needs # + # = # hours, and there are #",
     order, 30 * 1, 30 * 2, dot(A[1], order), b[1])
assert dot(A[0], order) <= 100
says(r"x_1 + #x_2 &\le # \\ -x_1 &\le # \\ -#x_2 &\le # \end{aligned}", 2, 80, -30, 2, -60)
says(r"The sum is $# \le #$. That is false", 0, 80 - 30 - 60)
rows = A + [[-1, 0], [0, -1]]
right = [100, 80, -30, -30]
multipliers = [0, 1, 1, 2]
same(add(multipliers, rows), [0, 0])
same(dot(multipliers, right), -10)
says("and the multipliers $(#, #, #, #)$ prove it", multipliers)
given("In a model with 50,000 limits", "a size to think of, not a fact")
given("y^T A = 0$ and $y^T b < 0", "zeros of the theorem")
given("The second statement is the sum $0 \\le$", "a zero of the theorem")
says(r"We have $x_1 \ge #$ and $x_2 \ge #$", order)
says(r"x_1 \le # - #x_2, \qquad x_1 \le # - #x_2.", 80, 2, F(100, 2), F(1, 2))
says(r"two conditions: $# \le # - #x_2$ and $# \le # - #x_2$. That is, $x_2 \le #$ and $x_2 \le #$", 30, 80, 2, 30, 50, F(1, 2), F(80 - 30, 2), F(50 - 30) / F(1, 2))
says(r"It must be at least #, and $# \le #$ is false", 30, 30, 25)

# Zeros and ones that belong to the theorems
for words in ["$n = 0$ the limits read $0 \\le b_i$", "that one with the multiplier 1 is", "Now let $n \\ge 1$", "\\qquad 0 \\le \\gamma_l", "and all $0 \\le \\gamma_l$. It has $n - 1$",
              "add up its limits to $0 \\le$", "add up to $0 \\le$ a negative number, with", "then $0 = y^T A x \\le y^T b < 0$", "| 1 | $Ax \\le b$, $\\; x \\ge 0$ | $y \\ge 0$, $\\; A^T y \\ge 0$, $\\; b^T y < 0$ |",
              "| 2 | $Ax = b$, $\\; x \\ge 0$ | $A^T y \\ge 0$, $\\; b^T y < 0$ |", "| 3 | $Ax < 0$ in every row | $y \\ge 0$, $\\; y \\ne 0$, $\\; A^T y = 0$ |",
              "*Row 1.* Write $x \\ge 0$ as $-x \\le 0$", "With $v \\ge 0$", "when $A^T y - v = 0$, which means that $A^T y \\ge 0$", "so $b^T y < 0$ remains", "*Row 2.*", "use row 1 with the multipliers $u \\ge 0$ and $w \\ge 0$",
              "*Row 3.* If $Ax < 0$", "satisfies $Ax \\le -1$ in every row", "some $y \\ge 0$ has $A^T y = 0$ and $-\\sum_i y_i < 0$", "Row 2 has a picture", "with $x \\ge 0$ form a cone", "Row 3 is a form", "then $Ax < 0$ means a sure profit",
              "-c^T x + b^T y &\\le 0 \\\\ x \\ge 0, \\quad y &\\ge 0", "Row 1 of <Ref", "multipliers $u \\ge 0$ for the first group, $v \\ge 0$ for the second and a number $t \\ge 0$", "b^T u - c^T v &< 0", "*If $t > 0$,*", "*If $t = 0$,* then $A^T u \\ge 0$ and $Av \\le 0$",
              "x^T (A^T u) \\ge 0", "y^T (A v) \\le 0", "So $b^T u - c^T v \\ge 0$", "no solution with $y \\ge 0$", "gives a $v \\ge 0$ with $Av \\le 0$ and $c^T v > 0$", "feasible for every $t \\ge 0$",
              "with $x, s \\ge 0$", "$c_j - y^T A_j \\le 0$", "$0 - y_i \\le 0$, so $y_i \\ge 0$", "\\quad x \\ge 0 \\end{aligned} $$ with $m$ limits", "\\quad y \\ge 0 \\end{aligned} $$ with one variable", "With $y_1, y_2 \\ge 0$ the sum", "Since $x \\ge 0$", "Since $y \\ge 0$",
              "- If $x_j \\ge 0$", "- If $x_j \\le 0$", "| Limit with $\\le$ | $y_i \\ge 0$ | $y_i \\le 0$ |", "| Limit with $\\ge$ | $y_i \\le 0$ | $y_i \\ge 0$ |", "| Variable $x_j \\ge 0$ |", "| Variable $x_j \\le 0$ |",
              "so $y_1 \\ge 0$. The second is an equation, so $y_2$ may be any number. The sum", "gives a price $y_i \\ge 0$ in a minimization", "for every limit, $y_i = 0$ or", "for every variable, $x_j = 0$ or",
              "2. There is a $y \\ge 0$ with $y^T A = 0$"]:
    given(words, "zeros and ones that belong to the statement")
given("The function $1/x$ for $x \\ge 1$", "an example: it falls towards zero and never gets there")
for text in ["In 1947 George Dantzig", "his theorem on games of 1928", "only in 2013 that Ilan Adler"]:
    given(text, "from the source von-stengel-2024")
given("from 1951<Cite", "from the source wayne-duality")

# --- Both impossible
says(r"& x_1 - x_2 \le # \\ & -x_1 + x_2 \le # \\", -1, -1)
given("& x_1, x_2 \\ge 0 \\end{aligned}", "the signs of the variables")
says(r"The sum of the two limits is $# \le #$, so there is no plan", add([1, 1], [[1, -1], [-1, 1]])[0], -2)
says(r"& y_1 - y_2 \ge # \\ & -y_1 + y_2 \ge # \\", 1, 1)
given("& y_1, y_2 \\ge 0 \\end{aligned}", "the signs of the prices")
says(r"its limits add up to $# \ge #$", 0, 2)
assert linprog([-1, -1], A_ub=[[1, -1], [-1, 1]], b_ub=[-1, -1]).status == 2
assert linprog([-1, -1], A_ub=[[-1, 1], [1, -1]], b_ub=[-1, -1]).status == 2

# --- Complementary slackness
says("Suppose you are given the plan of # valves and # pumps", 40, 20)
says(r"#y_1 + y_2 &= # \\ y_1 + #y_2 &= #", 2, 40, 2, 50)
says("This gives $y_1 = #$ and $y_2 = #$. Both are zero or more", solve2([[2, 1], [1, 2]], c))
A3, b3 = A + [[0, 1]], b + [10]
plan = [45, 10]
says(r"casings for only # pumps this week. A new limit $x_2 \le #$ joins", 10, 10)
says("Somebody proposes # valves and # pumps, for # USD", plan, dot(c, plan))
says("It uses # × # + # = # machining hours, # + # × # = # assembly hours and all # casings. There are # assembly hours left, so $y_2 = #$",
     2, 45, 10, dot(A[0], plan), 45, 2, 10, dot(A[1], plan), 10, 80 - dot(A[1], plan), 0)
says(r"#y_1 &= # \\ y_1 + y_3 &= # \end{aligned} $$ This gives $y_1 = #$ and $y_3 = #$", 2, 40, 50, 20, 50 - 20)
says("the bill is # × # + # × # = # USD", 20, 100, 30, 10, dot([20, 0, 30], b3))
three = best(c, A3, b3)
same(three.x, plan)
same(-three.ineqlin.marginals, [20, 0, 30])
says("A machining hour is now worth # USD instead of # USD, an assembly hour nothing, and one more casing would bring in # USD", 20, 10, 30)
claim = [30, 25]
says("a colleague proposes # valves and # pumps. \"All # assembly hours", claim, dot(A[1], claim))
says("The plan needs # × # + # = # machining hours, so # are left", 2, 30, 25, dot(A[0], claim), 100 - dot(A[0], claim))
says("asks for $y_2 = #$, and the pump for $#y_2 = #$", 40, 2, 50)
says("The plan earns # USD, and the test does not say", dot(c, claim))

# --- Three power plants
cost, capacity, demand = [20, 35, 80], [150, 100, 200], 260
says("A city needs # megawatts", demand)
for name, one, limit in zip(["Hydro", "Gas", "Oil"], cost, capacity):
    says(f"| {name} | # USD | # MW |", one, limit)
says(r"\text{minimize } & #x_1 + #x_2 + #x_3 \\ \text{subject to } & x_1 + x_2 + x_3 = # \\ & x_1 \le # \\ & x_2 \le # \\ & x_3 \le # \\", cost, demand, capacity)
given("& x_1, x_2, x_3 \\ge 0", "the signs of the variables")
plants = linprog(cost, A_eq=[[1, 1, 1]], b_eq=[demand], bounds=[(0, v) for v in capacity], method="highs")
output = [150, 100, 10]
same(plants.x, output)
says("# MW of hydro, # MW of gas and the last # MW of oil. That costs # + # + # = # USD", output, [p * q for p, q in zip(cost, output)], dot(cost, output))
says(r"\text{max } & #\lambda + #\mu_1 + #\mu_2 + #\mu_3 \\ \text{s.t. } & \lambda + \mu_1 \le # \\ & \lambda + \mu_2 \le # \\ & \lambda + \mu_3 \le # \\", demand, capacity, cost)
given("& \\mu_1, \\mu_2, \\mu_3 \\le 0", "the signs of the prices")
price = cost[2]
mu = [cost[0] - price, cost[1] - price, 0]
says(r"so $\mu_3 = #$. All three plants run", mu[2])
says(r"The third gives $\lambda = #$. Then $\mu_1 = # - # = #$ and $\mu_2 = # - # = #$", price, cost[0], price, mu[0], cost[1], price, mu[1])
same(plants.eqlin.marginals, [price])
same(plants.upper.marginals, mu)
floor = demand * price + dot(mu, capacity)
says("The floor is # − # − # = # USD", demand * price, 150 * 60, 100 * 45, floor)
same(floor, plants.fun)
says("One more megawatt would have to come from oil, so it costs # USD", price)
says("would replace oil and save # USD", price - cost[0])
says("the price of that limit is #:", mu[0])
says("If the city pays # USD for every megawatt-hour, it pays # USD, and the plants spend # USD. The other # USD is what the capacities of the two cheap plants are worth: # USD for hydro and # USD for gas",
     price, demand * price, plants.fun, demand * price - 7300, 9000, 4500)
says("What if the demand is exactly # MW?", 150 + 100)
says("a price between # USD and # USD. One megawatt more costs # USD, one less saves # USD", 35, 80, 80, 35)


def cost_of(d):
    return linprog(cost, A_eq=[[1, 1, 1]], b_eq=[d], bounds=[(0, v) for v in capacity], method="highs").fun


same([cost_of(251) - cost_of(250), cost_of(250) - cost_of(249)], [80, 35])

# --- Code and practice
says("Here is the order for # valves and # pumps", order)
says("These are our multipliers #, #, # and #", multipliers)
says("The sum then says that zero is at least #", 30 + 60 - 80)
says("The answer must be # and #. If it is # and #, you know what to do", 10, 20, -10, -20)
says("as the # machining hours showed", 200)
says("One more machining hour is worth up to # USD this week. One more assembly hour is worth up to # USD", 10, 20)
says("can buy overtime for # USD an hour", 15)
says("# valves and # pumps need # hours of assembly, and there are #", order, 90, 80)
says("\"I have a plan that earns #. How do I prove that nothing earns more?", 2600)
says(r"a false statement such as $# \le #$", 0, -10)

for words in ["*Part 1.*", "*Part 2.*", "*Part 3.*"]:
    given(words, "the parts of an exercise")

# --- Exercise: write a dual and close the gap
c2, A2, b2 = [3, 5], [[1, 2], [4, 1]], [10, 12]
says(r"maximizing $#x_1 + #x_2$ subject to $x_1 + #x_2 \le #$, $#x_1 + x_2 \le #$ and $x_1, x_2 \ge #$", c2, 2, 10, 4, 12, 0)
says("What do the prices $(#, #)$ prove? And the plan $(#, #)$?", 3, 1, 1, 4)
says(r"\text{minimize } & #y_1 + #y_2 \\ \text{subject to } & y_1 + #y_2 \ge # \\ & #y_1 + y_2 \ge # \\", b2, 4, 3, 2, 5)
says("At the prices $(#, #)$ the first product costs $# + # = #$ and the second $# + # = #$", 3, 1, 3, 4, dot([1, 4], [3, 1]), 6, 1, dot([2, 1], [3, 1]))
says("worth more than $# + # = #$. The plan $(#, #)$ uses $# + # = #$ of the first resource and $# + # = #$ of the second. It fits and is worth $# + # = #$. So the best value lies between # and #",
     30, 12, dot(b2, [3, 1]), 1, 4, 1, 8, dot(A2[0], [1, 4]), 4, 4, dot(A2[1], [1, 4]), 3, 20, dot(c2, [1, 4]), 23, 42)
x = solve2(A2, b2)
y = solve2(list(zip(*A2)), c2)
says("$x_1 + #x_2 = #$ and $#x_1 + x_2 = #$. This gives $x_1 = #$ and $x_2 = #$, with the value $# + # = #$", 2, 10, 4, 12, x, 6, 20, dot(c2, x))
says("$y_1 + #y_2 = #$ and $#y_1 + y_2 = #$. This gives $y_1 = #$ and $y_2 = #$", 4, 3, 2, 5, y)
says("The bill is $# + # = # = #$", 10 * y[0], 12 * y[1], F(182, 7), dot(b2, y))
same(-best(c2, A2, b2).fun, 26)

# --- Exercise: all the signs at once
says(r"\text{minimize } & #x_1 + #x_2 - x_3 \\ \text{subject to } & x_1 + x_2 \ge # \\ & x_1 - x_3 = # \\ & x_2 + x_3 \le # \\ & x_1, x_2 \ge #, \quad x_3 \text{ any number}", 5, 2, 4, 2, 6, 0)
signs = linprog([5, 2, -1], A_ub=[[-1, -1, 0], [0, 1, 1]], b_ub=[-4, 6], A_eq=[[1, 0, -1]], b_eq=[2], bounds=[(0, None), (0, None), (None, None)], method="highs")
plan = [0, 4, -2]
same(signs.fun, dot([5, 2, -1], plan))
says("show that $x = (#, #, #)$ is optimal", plan)
given("has $\\ge$ already, so $y_1 \\ge 0$", "a sign")
given("must be turned around, so $y_3 \\le 0$", "a sign")
says("factors in the sum may be at most # and #", 5, 2)
says("its factor must be exactly $#$. $$", -1)
says(r"\text{maximize } & #y_1 + #y_2 + #y_3 \\ \text{subject to } & y_1 + y_2 \le # \\ & y_1 + y_3 \le # \\ & -y_2 + y_3 = # \\", 4, 2, 6, 5, 2, -1)
given("& y_1 \\ge 0, \\quad y_2 \\text{ any number}, \\quad y_3 \\le 0", "the signs of the prices")
says(r"It fits: $# + # = #$, $# + # = #$ and $# - # = # \le #$. Its cost is $# + # = #$", 0, 4, 4, 0, 2, 2, 4, 2, 2, 6, 8, 2, dot([5, 2, -1], plan))
prices = [2, 1, 0]
says("so $y_3 = #$. The equation for $x_3$ then gives $y_2 = #$. Since $x_2$ is positive, its limit holds with equality, so $y_1 = #$", prices[::-1])
says(r"Check the rest: $y_1 + y_2 = # \le #$, and the signs are right. The floor is $# + # + # = #$", 3, 5, 8, 2, 0, dot([4, 2, 6], prices))

# --- Exercise: test a plan without solving
c3, A3, b3 = [40, 50, 60], [[2, 1, 2], [1, 2, 2], [1, 0, 1]], [100, 80, 30]
says("A manifold earns # USD and needs # hours of machining, # hours of assembly and # hour on a test bench. A valve also needs # hour on the bench, and a pump needs none. The bench is free for # hours",
     60, 2, 2, 1, 1, 30)
plan = [0, 10, 30]
says("Somebody proposes # pumps and # manifolds", 10, 30)
used = [dot(row, plan) for row in A3]
says("The plan earns # + # = # USD. It uses # + # = # machining hours, # + # = # assembly hours and # bench hours. So # machining hours are left, and $y_1 = #$",
     500, 1800, dot(c3, plan), 10, 60, used[0], 20, 60, used[1], used[2], 100 - used[0], 0)
p2 = F(50, 2)
p3 = 60 - 2 * p2
says("so $#y_2 = #$ and $y_2 = #$. Manifolds are made, so $#y_2 + y_3 = #$ and $y_3 = #$", 2, 50, p2, 2, 60, p3)
says("A valve costs $# + # = #$ USD at these prices and brings # USD", p2, p3, p2 + p3, 40)
says("a valve earns # USD more than its hours", 40 - p2 - p3)
end = best(c3, A3, b3)
same(end.x, [30, 25, 0])
says("It ends at # valves and # pumps for # USD", 30, 25, -end.fun)

# --- Exercise: prove that it cannot be done
says(r"x_1 + x_2 &\ge # \\ #x_1 + x_2 &\le # \\ x_2 &\le #", 12, 2, 14, 8)
says("by how much the # has to grow", 14)
rows, right, multipliers = [[-1, -1], [2, 1], [0, 1]], [-12, 14, 8], [2, 1, 1]
same(add(multipliers, rows), [0, 0])
says(r"as $-x_1 - x_2 \le #$ and call the multipliers $y_1, y_2, y_3 \ge #$", -12, 0)
says(r"-y_1 + #y_2 &= # \\ -y_1 + y_2 + y_3 &= #", 2, 0, 0)
says("With $y_2 = #$ this gives $y_1 = #$ and $y_3 = #$. The right sides add up to $# + # + # = #$. So the limits together say $# \\le #$",
     1, 2, 1, -24, 14, 8, dot(multipliers, right), 0, -2)
says(r"If the # is replaced by $b$, the sum says $# \le b - #$. That is false for every $b$ below #. For $b = #$ the point $x_1 = #$, $x_2 = #$", 14, 0, 16, 16, 16, 4, 8)
same([dot(row, [4, 8]) for row in rows], [-12, 16, 8])
says("So the # has to grow by #", 14, 2)

# --- Exercise: two players
given(r"\sum_i p_i M_{ij} \le 0 \quad", "a zero of the model")
given(r"\sum_i p_i = 1, \quad p \ge 0", "probabilities")
given(r"\sum_j M_{ij} q_j \ge 0 \quad", "a zero of the model")
given(r"\sum_j q_j = 1, \quad q \ge 0", "probabilities")
given("with a multiplier $q_j \\ge 0$", "a sign")
given("exactly one: $\\sum_j q_j = 1$", "probabilities")
given("at least zero: $w - \\sum_j M_{ij} q_j \\ge 0$", "a zero of the model")
M = [[3, -1], [-2, 1]]
says("with the rows $(#, #)$ and $(#, #)$", M)
says("the columns pay $#p - #(# - p) = #p - #$ and $-p + (# - p) = # - #p$", 3, 2, 1, 3 + 2, 2, 1, 1, 2)
p = F(1 + 2, 5 + 2)
says("they are equal, at $p = #$, and both are then $#$", p, 5 * p - 2)
same(5 * p - 2, 1 - 2 * p)
says("the rows pay $#q - (# - q) = #q - #$ and $-#q + (# - q) = # - #q$", 3, 1, 4, 1, 2, 1, 1, 3)
q = F(1 + 1, 4 + 3)
says("They are equal at $q = #$, and both are $#$", q, 4 * q - 1)
same([4 * q - 1, 1 - 3 * q], [5 * p - 2, 5 * p - 2])
game = linprog([0, 0, -1], A_ub=[[-3, 2, 1], [1, -1, 1]], b_ub=[0, 0], A_eq=[[1, 1, 0]], b_eq=[1], bounds=[(0, None), (0, None), (None, None)], method="highs")
same(game.x, [p, 1 - p, F(1, 7)])
says("The game favors the row player by $#$", F(1, 7))

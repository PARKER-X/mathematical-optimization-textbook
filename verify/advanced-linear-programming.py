import sys
from fractions import Fraction as F
from math import log, sqrt

import numpy as np
from scipy.optimize import linprog

from book import given, same, says

sys.path.append("../code/advanced-linear-programming")
from fill_in import entries

apex = np.array([[2.0, 1], [1, 2]])
third = F(1, 3)


def best(c, A, b, **more):
    result = linprog(-np.array(c, float), A_ub=A, b_ub=b, method="highs", **more)
    assert result.success
    return result.x, -result.fun


# --- The size of a tableau
says("was # valves and # pumps", best([40, 50], apex, [100, 80])[0])
says("There are only # casings", 10)
rows, columns = 10_000, 100_000
says("a real company, with # limits and # variables", rows, columns)
says("it has # rows and # columns. That is a billion numbers, or # gigabytes if each takes # bytes", rows, columns, rows * columns * 8 / 1e9, 8)
same(rows * columns, 1e9)
says("appears in # limits, the matrix $A$ has only # entries", 5, 5 * columns)

# --- The revised method
given(r"subject to $Ax = b$ and $x \ge 0$, with a basis", "zero of the standard form")
given("1. *Which variable should enter?*", "number in a list")
given("2. *Who leaves?*", "number in a list")
given("3. *Then we take the step.*", "number in a list")
given("with $d_i > 0$ decides", "zero of the ratio test")
says("The other # columns", columns - 1)
says("$x_B = (#, #)$. *Step one.* The prices are $y = (#, #)$, so the reduced costs are the profits, # and #. Pumps enter. Their column is $d = (#, #)$", 100, 80, 0, 0, 40, 50, 1, 2)
given("The ratios are $100/1 = 100$ and $80/2 = 40$, so idle assembly", "100 divided by 1 and 80 divided by 2")
says("After making # pumps, # machining hours are idle", 40, 100 - 40)
B = np.array([[1.0, 1], [0, 2]])
says(r"B = \begin{bmatrix} # & # \\ # & # \end{bmatrix}, \qquad c_B = (#, #).", B.ravel(), 0, 50)
y = np.linalg.solve(B.T, [0, 50])
says("are $y_1 = #$ and $y_1 + #y_2 = #$. So $y = (#, #)$: machining is not scarce, and an assembly hour is worth # USD. A valve costs $# \\times # + # \\times # = #$ USD and earns # USD. Its reduced cost is #", 0, 2, 50, y, 25, 2, 0, 1, 25, 25, 40, 40 - y @ [2, 1])
d = np.linalg.solve(B, [2, 1])
says("are $d_1 + d_2 = #$ and $#d_2 = #$, so $d = (#, #)$", 2, 2, 1, d)
given("The ratios are $60/1.5 = 40$ and $40/0.5 = 80$", "60 divided by 1.5 and 40 divided by 0.5")
same([60 / 1.5, 40 / 0.5], [40, 80])
says("and we have # valves and # pumps", 40, 40 - 40 * d[1])
says("$y = (#, #)$. An idle hour has the reduced cost # or #", 10, 20, -10, -20)

# --- LU
says("For # rows it would have # million entries", rows, rows**2 / 1e6)
says(r"\begin{bmatrix} # & # \\ # & # \end{bmatrix} = \begin{bmatrix} # & # \\ # & # \end{bmatrix} \begin{bmatrix} # & # \\ # & # \end{bmatrix}.", apex.ravel(), 1, 0, 0.5, 1, 2, 1, 0, 1.5)
same(np.array([[1, 0], [0.5, 1]]) @ np.array([[2, 1], [0, 1.5]]), apex)
n = 200
arrow = np.diag(np.arange(2.0, n + 2))
arrow[0], arrow[:, 0] = 1, 1
arrow[0, 0] = n
back = np.arange(n)[::-1]
says("For # rows the good order needs # numbers, and the bad one #", n, entries(arrow[np.ix_(back, back)]), entries(arrow))
given(r"with $d_p \ne 0$. Then", "zero of the theorem")
given("$E$ has a single 1, which", "one of the identity matrix")
rng = np.random.default_rng(1)
M, a = rng.random((5, 5)), rng.random(5)
E = np.eye(5)
E[:, 2] = np.linalg.solve(M, a)
swapped = M.copy()
swapped[:, 2] = a
same(M @ E, swapped)
given("calls 100 updates a reasonable value", "in the source, page 79")

# --- Pricing
says("the profit per unit is # USD instead of # USD", 12 * 40, 40)
says("it moves by # and the basic", 1)
says(r"\sqrt{# + d_1^2 + \dots + d_m^2}", 1)
given(r"\sqrt{1 + \lVert B^{-1}A_q \rVert^2}", "the same one")
given(r"valves climb with $40/\sqrt{6} \approx 16.3$ and pumps with $50/\sqrt{6} \approx 20.4$ USD", "worked out in the next line")
same([round(40 / sqrt(1 + 4 + 1), 1), round(50 / sqrt(1 + 1 + 4), 1)], [16.3, 20.4])
says("a valve column is $(#, #)$, and its steepness", 24, 12)
given(r"$480/\sqrt{721} \approx 17.9$", "worked out in the next line")
same([1 + 24**2 + 12**2, round(480 / sqrt(721), 1)], [721, 17.9])
said = open("../code/advanced-linear-programming/check_revised.py.out", encoding="utf-8").read().splitlines()[-1]
says("the better rule needs # steps instead of #", int(said.split("cost,")[1].split()[0]), int(said.split()[0]))

# --- The dual simplex method
says(r"a new limit $x_2 \le #$. Write it with a slack: $x_2 + s_3 = #$", 10, 10)
says("Since $s_3 = # - x_2$ and $x_2 = # + #s_1 - #s_2$", 10, 20, third, 2 * third)
says(r"x_1 &= # - #s_1 + #s_2 \\ x_2 &= # + #s_1 - #s_2 \\ s_3 &= # - #s_1 + #s_2 \\ Z &= # - #s_1 - #s_2", 40, 2 * third, third, 20, third, 2 * third, 10 - 20, third, 2 * third, 2600, 10, 20)
says("the profit is at most # USD. If the plan $s_1 = s_2 = #$", 2600, 0)
says("because then $s_3 = #$", -10)
says("raises it by $#$ and costs # USD. That is # USD for each casing saved. There is no other choice. We need # casings, so $s_2 = #$", 2 * third, 20, 20 / (2 * third), 10, 10 / (2 * third))
plan, value = best([40, 50], [*apex, [0, 1]], [100, 80, 10])
says(r"x_1 &= #, & x_2 &= #, \\ s_3 &= #, & Z &= #.", plan, 0, value)
for words in [r"= \beta_r < 0, $$", r"are all $\bar{c}_j \le 0$, and a row with $\beta_r < 0$", r"with $\alpha_{rj} < 0$. If", r"\alpha_{rq} \ge 0$. After", r"If $\alpha_{rj} \ge 0$, we", r"If $\alpha_{rj} < 0$, then", r"\alpha_{rq} > 0$, and each unit changes the value by $\bar{c}_q \le 0$"]:
    given(words, "zeros of the theorem")

says("needs # nurses. Own nurses cost # USD, # are free, and agency nurses cost # USD", 6, 200, 4, 300)
says("beyond the #, and $s_2$", 6)
says(r"e_1 &= # + x_1 + x_2 \\ s_2 &= # - x_1 \\ Z &= #x_1 + #x_2", -6, 4, 200, 300)
says("$e_1 = #$ is not allowed. Both kinds of nurses raise it by #. An own nurse costs # USD, an agency nurse # USD. Take the cheaper one: $x_1 = #$. Written with the new basis, $x_1 = # + e_1 - x_2$", -6, 1, 200, 300, 6, 6)
says(r"s_2 &= # - e_1 + x_2 \\ Z &= # + #e_1 + #x_2.", 4 - 6, 200 * 6, 200, 300 - 200)
says("Now $s_2 = #$: two own nurses", -2)
says("costs # USD more. So $x_2 = #$, then $x_1 = #$, and the cost is # USD", 100, 2, 4, 200 * 4 + 300 * 2)
says("The cost came up from below: #, #, #.", 0, 1200, 1400)
says("the staff room with # beds instead of the limit on own nurses: $s_2 = # - x_1 - x_2$. After the first repair, $x_1 = # + e_1 - x_2$", 4, 4, 6)
says("s_2 = # - e_1. $$ $s_2$ is negative", 4 - 6)
says("$s_2 + e_1 = #$, but two numbers that are zero or more cannot add up to #", -2, -2)

# --- Restarts
says("a random problem with # limits and # variables", 300, 600)
lines = open("../code/advanced-linear-programming/warm_start.py.out", encoding="utf-8").read().splitlines()[-3:]
first = int(lines[0].split()[2])
old, new = ([int(v) for v in line.split("[")[1].split("]")[0].split(",")] for line in lines[1:])
says("The first solve takes # steps. After each change, the restart needs between # and #, and the new start more than #", first, min(old), max(old), 600)
assert 600 < min(new)

# --- Bounds
says("at most # casings, at most # hours", 10, 24)
says("With # variables and a bound on each, the basis would grow from # rows to #", columns, rows, rows + columns)
for number in "123":
    given({"1": "1. A basic variable falls", "2": "2. A basic variable rises", "3": "3. The entering variable reaches"}[number], "number in a list")
says(r"Maximize $#x_1 + #x_2$ with # machining hours, # assembly hours and $# \le x_2 \le #$", 40, 50, 100, 80, 0, 10)
says("Pumps enter, with # USD each. Machining would allow # pumps, assembly #, and the bound of the variable itself #. The bound comes first. So the pumps flip to #, and # machining and # assembly hours are left", 50, 100, 40, 10, 10, 90, 60)
says("Valves enter, with # USD each", 40)
given("Machining allows $90/2 = 45$, assembly 60", "90 divided by 2, and 60 divided by 1")
says("and the plan is # valves and # pumps, for # USD", plan, value)
says("The prices are $y = (#, #)$. The pump has the reduced cost $# - # = #$", 20, 0, 50, 20, 30)
says("what one more casing would be worth: # USD", best([40, 50], [*apex, [0, 1]], [100, 80, 11])[1] - value)

# --- Rounding
given("about 16 digits", "a double has 53 binary digits")
says("Their values are $#$, about #, and #, and they fall by $#$, # and # per unit. The ratios are #, a tiny bit more than #, and #", 1e-8, 10, 25, 1e-9, 1, 2, 1e-8 / 1e-9, 10, 25 / 2)
says("Then its row is divided by $#$. Every rounding error in this row, perhaps $#$, becomes $#$", 1e-9, 1e-16, 1e-16 / 1e-9)
says("and its divisor is #", 1)
given("typically $10^{-7}$", "HiGHS's default, in the source")
given("1. Find how far the step", "number in a list")
given("2. Among all rows that are reached", "number in a list")
says("a cost of $#$ per unit keeps it there. For a solver with the tolerance $#$, the value $x_1 = #$ is", 1e9, 1e-6, 1e-6)
says(r"# \times # = #. $$ The solver", 1e9, 1e-6, 1000)
says("closer to #, and undo it", 1)
given("both 0.0001 and 1,000,000", "an example of sizes")

# --- The barrier
says("for # USD each, and at most #. The best plan is # pumps", 50, 40, 40)
says(r"#x + \mu \ln x + \mu \ln(# - x).", 50, 40)
given(r"The number $\mu > 0$ says", "zero")
says(r"# + \frac{\mu}{x} - \frac{\mu}{# - x} = #.", 50, 40, 0)


def middle(mu):
    """The solution of 50 x (40 - x) + mu (40 - 2 x) = 0 between 0 and 40, and a check that nothing nearby is better."""
    x = max(np.roots([-50, 2000 - 2 * mu, 40 * mu]))
    worth = lambda v: 50 * v + mu * log(v) + mu * log(40 - v)
    assert worth(x) >= max(worth(x - 0.01), worth(x + 0.01))
    assert 50 * (40 - x) <= 2 * mu
    return x


says(r"For $\mu = #$ the solution is $x \approx #$, for $\mu = #$ it is #, and for $\mu = #$ it is #. The weaker the barrier, the closer we get to #", 500, round(middle(500), 2), 50, round(middle(50), 2), 5, round(middle(5), 2), 40)
for words in [r"subject to $Ax = b$ and $x \ge 0$. Keep the equations, and replace $x \ge 0$ by", r"- y^T A_j = 0$. Give", r"x, s &> 0.", r"For $\mu = 0$, the third", r"with $0 < \sigma < 1$"]:
    given(words, "zeros and ones of the derivation")
ipm = open("../code/advanced-linear-programming/interior_point.py.out", encoding="utf-8").read().splitlines()[-3:]
says("The problem becomes # times larger, and the number of steps goes from # to #", 320 / 20, int(ipm[0].split()[-2]), int(ipm[2].split()[-2]))
given("such as 0.0000003 instead of zero", "an example of a size")

given("Karmarkar's paper of 1984", "in the record of the paper")

# --- Choosing
says("A tree with # related problems", 10_000)
says("a restart costs perhaps # steps and a new start #, so the tree takes # steps instead of # million", 20, 600, 10_000 * 20, 10_000 * 600 / 1e6)
given("One problem with 2 million variables", "an example of a size")

# --- Presolve
says(r"The limit $#x_1 \le #$ is a bound, $x_1 \le #$", 2, 30, 15)
says("If $x_3 = #$ is known, put # into", 5, 5)
given(r"\sum_{a_j > 0} a_j l_j + \sum_{a_j < 0} a_j u_j", "zeros of the definition")
given(r"\sum_{a_j > 0} a_j u_j + \sum_{a_j < 0} a_j l_j", "zeros of the definition")
says(r"with $x_1 + x_2 \le #$, $x_1 \ge #$ and $x_2 \ge #$, the least is #", 10, 4, 7, 4 + 7)
given("$a_k > 0$ has the room", "zero")
says(r"& x + y + #z \\ \text{subject to } & x + #y + z = # \\ & x, y, z \ge #.", 5, 2, 10, 0)
says("$z = # - x - #y$, and put this into the objective: $# - #x - #y$", 10, 2, 5 * 10, 5 - 1, 5 * 2 - 1)
says(r"$z \ge #$, and that means $x + #y \le #$", 0, 2, 10)
single = linprog([1, 1, 5], A_eq=[[1, 2, 1]], b_eq=[10], method="highs")
says("The best plan is $y = #$ with the cost #", single.x[1], single.fun)
same(linprog([-4, -9], A_ub=[[1, 2]], b_ub=[10], method="highs").fun + 50, single.fun)
same(linprog([-4, -9], method="highs").status, 3)
says(r"that $x \le #$ and $y \le #$, then $x + #y$ is at most #, and $z$ is at least # in every plan", 3, 2, 2, 3 + 2 * 2, 10 - 7)
says("sets such a variable to # for a moment, then to #", 0, 1)

# --- Practice and product
given("do not read 2.9999999 as 2", "an example")
says('The planner types "# casings"', 10)
says("With # casings you make # valves more and # pumps less. The profit falls from # USD to # USD. # assembly hours are now free. Each casing you can still get is worth # USD", 10, 45 - 40, 20 - 10, 2600, 2300, 80 - 45 - 2 * 10, 30)

# --- What the review added
def printed(name):
    return open(f"../code/advanced-linear-programming/{name}.py.out", encoding="utf-8").read()


says("The figure eliminates row and column # first", 1)
rho = np.linalg.solve(np.array([[2, 1, 0], [1, 2, 0], [0, 1, 1]]).T, [0, 0, 1])
same(rho, [1 / 3, -2 / 3, 1])
says(r"B = \begin{bmatrix} # & # & # \\ # & # & # \\ # & # & # \end{bmatrix}. $$ We want the third row", 2, 1, 0, 1, 2, 0, 0, 1, 1)
says(r"are $#\rho_1 + \rho_2 = #$ for the valves, $\rho_1 + #\rho_2 + \rho_3 = #$ for the pumps, and $\rho_3 = #$. So $\rho = (#, #, #)$", 2, 0, 2, 0, 1, third, -2 * third, 1)
says("The columns of the idle hours are $(#, #, #)$ and $(#, #, #)$. Their entries are $#$ and $#$", 1, 0, 0, 0, 1, 0, third, -2 * third)
says("where $e_r$ has a # in position $r$", 1)
given("the basic variable of row $r$ must become 1, and the columns of all other basic variables 0", "the definition of a tableau row")

found = printed("bounds").splitlines()
steps, flips = [int(word) for word in found[4].replace(",", " ").split() if word.isdigit()][1:]
small, large = [int(word) for word in found[5].replace(",", " ").split() if word.isdigit()]
says("In the second problem # products have an upper bound each. Of the # steps, # are flips", 200, steps, flips)
says("And the basis has # rows instead of #", small, large)

given(r"Suppose there are a plan $\hat{x} > 0$ and prices $\hat{y}$ with $\hat{s} = c - A^T\hat{y} > 0$. Then for every $\mu > 0$", "zeros of the definition")
given(r"$Ax = b$ and $x \ge 0$. Suppose there are a plan", "zero of the definition")
given(r"Because $\hat{s}_j > 0$, each term", "zero of the definition")
given("A single equation such as $x_1 + x_2 = 0$", "an example")
same([x for x in linprog([1, 1], A_eq=[[1, 1]], b_eq=[0], method="highs").x], [0, 0])

x, w, sx, sw = 20, 20, 25, 75
says("One step for the workshop with # pumps", 40)
says("minimize $#x$ subject to $x + w = #$. We start at $x = #$ and $w = #$, in the middle. For the prices take $s_x = #$ and $s_w = #$", -50, 40, x, w, sx, sw)
says("a pump place costs # USD, a pump earns # USD, and the difference is # USD", sw, 50, sw - 50)
says(r"The products are $# \times # = #$ and $# \times # = #$. Their sum, #, is the gap: the profit is # USD, and the bill for the places is $# \times # = #$ USD. The average product is #. We aim for #",
     x, sx, x * sx, w, sw, w * sw, x * sx + w * sw, 50 * x, 40, sw, 40 * sw, (x * sx + w * sw) / 2, 400)
same(40 * sw - 50 * x, x * sx + w * sw)
dx, ds = np.linalg.solve([[sx, x], [-sw, w]], [400 - x * sx, 400 - w * sw])
says(r"The sum $x + w$ must stay #", 40)
says(r"#\,\Delta x + #\,\Delta s &= # - # \\ #\,\Delta x + #\,\Delta s &= # - #", sx, x, 400, x * sx, -sw, w, 400, w * sw)
says(r"$#\,\Delta x = #$. So $\Delta x = #$ and $\Delta s = #$", sx + sw, w * sw - x * sx, dx, ds)
says("$x = #$, $w = #$, $s_x = #$ and $s_w = #$. All are above zero, so the full step is allowed. The products are # and #, and the gap has fallen from # to #",
     x + dx, w - dx, sx + ds, sw + ds, (x + dx) * (sx + ds), (w - dx) * (sw + ds), 2000, (x + dx) * (sx + ds) + (w - dx) * (sw + ds))
says(r"Neither product is #, although we aimed for it. The reason is the term that we dropped: $\Delta x\,\Delta s = #$ in the first product and $+#$ in the second", 400, dx * ds, -dx * ds)
same([400 + dx * ds, 400 - dx * ds], [(x + dx) * (sx + ds), (w - dx) * (sw + ds)])
says("corrects for the dropped products, the # of our example", -dx * ds)

path = [line.split() for line in printed("interior_point").splitlines() if line.strip()[:1].isdigit() and "rows" not in line]
says("is not a plan: # valves and # pumps do not fit", float(path[0][1]), float(path[0][2]))
says("After four steps the numbers are close to # and #", round(float(path[4][1])), round(float(path[4][2])))

rows, columns, entries = [int(word) for word in printed("read_log").splitlines()[1].replace(";", " ").split() if word.isdigit()]
says("Here is the log of HiGHS for a model with # products", columns)
says("# rows, # columns and # entries, although a full matrix would have #", rows, columns, entries, rows * columns)
says("The entries of the matrix lie between # and #", 1, 8)
says("the right-hand sides go up to $#^{#}$, and the bounds to $#^{#}$", 10, 8, 10, 6)
says("# of the # rows are gone, and # columns", 19, rows, 4)
assert "rows 16(-19); columns 36(-4)" in printed("read_log")
given("removes 80 percent of your model", "an example")
says("*Steps.* # steps, and at the end", int(printed("read_log").split("iterations:")[1].split()[0]))
says("The pumps have the bound # as a bound", 10)

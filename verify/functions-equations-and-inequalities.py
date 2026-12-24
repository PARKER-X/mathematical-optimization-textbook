import math

import numpy as np
from scipy.optimize import linprog, minimize_scalar

from book import given, same, says

# --- The four tables
def cost(x): return 200 + 3 * x
def sales(p): return p * (200 - 4 * p)
def subscribers(m): return round(100 * 1.2**m)
def wages(h): return max(20 * h, 30 * h - 400)


def row(name, inputs, of):
    says("| " + "# | " * 5 + f"| {name} | " + "# | " * 5, *inputs, *map(of, inputs))
    return np.diff([of(x) for x in inputs]).tolist()


changes = [
    row("**printing cost**, USD", range(0, 401, 100), cost),
    row("**sales a week**, USD", range(0, 41, 10), sales),
    row("**subscribers** to her newsletter", range(5), subscribers),
    row("**wages**, USD", range(20, 101, 20), wages),
]
says("Put in # posters, get # USD", 200, cost(200))
says("We write $f(#) = #$ and read it \"f of # is #\"", 200, 800, 200, 800)
says("what # posters will cost", 500)

says("From # to # posters, the cost goes from # to # USD. That is # USD more for # posters more, so # USD per poster", 100, 200, cost(100), cost(200), 300, 100, 3)
says(r"\frac{# - #}{# - #} = #", 800, 500, 200, 100, 3)
says('"The slope is #" means nothing. "One more poster costs # USD"', 3, 3)
says("from # to # posters. Again #", 300, 400, (cost(400) - cost(300)) / 100)
says("The rule is $f(x) = # + #x$: # USD to set up the machine, and # USD for each poster", 200, 3, 200, 3)
says("From a price of # to # USD, the slope is # USD of sales per dollar of price. From # to # it is only #, from # to # it is #, and then it is #",
     0, 10, changes[1][0] / 10, 10, 20, changes[1][1] / 10, 20, 30, changes[1][2] / 10, changes[1][3] / 10)
says("| printing cost | #, #, #, # | | sales | #, #, #, # | | subscribers | #, #, #, # | | wages | #, #, #, # |", *sum(changes, []))
says("they *fall by the same amount*, # each time", -np.diff(changes[1])[0])
same(set(np.diff(changes[1])), {-800})
for a, b in ((120, 100), (144, 120), (173, 144), (207, 173)):
    same(round(a / b, 1), 1.2)
says("$#$, $#$ and so on are all #", 120 / 100, 144 / 120, 1.2)
given("it allows for 1 percent", "in the program")
says("what the # subscribers will do", 207)

# --- The three patterns, on random functions
rng = np.random.default_rng(1)
for a, b, c, h, x in rng.uniform(0.5, 3, (20, 5)):
    f = [a + b * z + c * z * z for z in (x, x + h, x + 2 * h)]
    assert math.isclose(f[2] - 2 * f[1] + f[0], 2 * c * h * h, rel_tol=1e-6)
    assert math.isclose(f[1] - f[0], b * h + 2 * c * h * x + c * h * h, rel_tol=1e-6)
    assert math.isclose(a * b ** (x + h), a * b**x * b**h)
says(r"$(x + h)^2 - x^2 = #xh + h^2$", 2)
given("each change differs from the one before by $2ch^2$", "tried above")
given("bh + 2chx + ch^2", "tried above")
given("with $r > 0$, each value", "a condition")
given(r"this change is larger by $2ch \cdot h = 2ch^2$", "tried above")
given(r"with $d \ne 0$ is called *affine*, and only with $d = 0$", "a definition")

# --- The price
def profit(p): return (p - 5) * (200 - 4 * p)


best = minimize_scalar(lambda p: -profit(p)).x
says("Mira sells $# - #p$ posters a week. One poster costs her # USD", 200, 4, 5)
says("Each poster earns $p - #$", 5)
says(r"(p - #)(# - #p) \\ & \quad = #p^2 + #p - #", 5, 200, 4, -4, 220, 1000)
same(np.polyfit([0, 10, 20], [profit(p) for p in (0, 10, 20)], 2).round(6).tolist(), [-4, 220, -1000])
says("The square $(p - #)^2 = p^2 - #p + #$ has the right middle term, because $# \\times # = #$", 27.5, 55, 27.5**2, 4, 55, 220)
says(r"#p^2 + #p - # \\ & \quad = #(p - #)^2 + #", -4, 220, 1000, -4, best, profit(best))
says("It is zero only at $p = #$. So the best price is # USD, with # posters a week and a profit of # USD", 27.5, best, 200 - 4 * 27.5, profit(27.5))
says("The sales alone, $p(# - #p)$, are largest at # USD, and they are # USD there. But at # USD the profit is #", 200, 4, 25, sales(25), 25, profit(25))
says(r"At # or at # USD, the profit is $# \times #^2 = #$ USD less", 26, 29, 4, 1.5, profit(27.5) - profit(26))
same(profit(26), profit(29))

# --- Growth and logarithms
says(r"# percent each month. After $x$ months there are $# \times #^x$", 20, 100, 1.2)
says("After # months there are #, and after # months #", 12, round(100 * 1.2**12), 24, round(100 * 1.2**24, -1))
says("multiplied the number of plans by #", 2)
says("the $x$ with $#^x = #$", 1.2, 2)
says("doublings that lead from # to $x$", 1)
says(r"It exists only for $x > #$. For the base $e \approx #$", 0, math.e)
says(r"$\log_2 # = #$, because $# \times # \times # = #$", 8, math.log2(8), 2, 2, 2, 8)
says(r"$\ln x \approx # \log_2 x$. The time to double is $\ln # / \ln # \approx #$ months", math.log(2), 2, 1.2, math.log(2) / math.log(1.2))


def orders(s): return 60 * math.log2(1 + s / 100)


says(r"bring $# \log_2(# + s/#)$ orders. For # USD that is # orders. The next # need another # USD, and the next # another #", 60, 1, 100, 100, orders(100), 60, 200, 60, 400)
same([orders(300), orders(700)], [120, 180])

says("# hours of machine time are divided", 10)
says("and also # hours for one and none", 10)
says("With $x_2 = # - x_1$", 10)
says("x_1(# - x_1) = # - (x_1 - #)^2", 10, 25, 5)
for x in (0, 1, 5, 8):
    assert x * (10 - x) == 25 - (x - 5) ** 2
says("This is largest at $x_1 = #$", 5)
says(r"cannot compute $\ln #$", 0)
says("Give it a start such as (#, #), or demand at least # hours", 5, 5, 0.01)

# --- Straight pieces
says("# USD an hour for the first # hours and # USD for each hour of overtime", 20, 40, 30)
says(r"\max(#h, \; #h - #)", 20, 30, 400)
says("Try # hours, where both are #", 40, wages(40))
for h in range(0, 100, 5):
    assert wages(h) == 20 * min(h, 40) + 30 * max(h - 40, 0)

SHOPS = [1, 2, 3, 7, 14]


def total(x): return sum(abs(x - s) for s in SHOPS)


says("at kilometers #, #, #, # and #", *SHOPS)
says(r"$|x - #| + |x - #| + |x - #| + |x - #| + |x - #|$. Stand at # and take", *SHOPS, 5)
same(total(4) - total(5), -1)
place = min(np.arange(0, 15, 0.1).round(1), key=total)
says("That is at kilometer #, the shop in the middle. The total is $# + # + # + # + # = #$ km", place, 2, 1, 0, 4, 11, total(3))
same([abs(3 - s) for s in SHOPS], [2, 1, 0, 4, 11])
says("The average of the five places is #. There the total is # km", np.mean(SHOPS), total(np.mean(SHOPS)))
says("$(# + #)/# = #$, with a longest way of # km", 1, 14, 2, 7.5, max(abs(7.5 - s) for s in SHOPS))

says("The first # sheets cost # USD each, and all further sheets only # USD. She needs # sheets", 100, 3, 2, 150)
says(r"$# \times # + # \times # = #$ USD", 100, 3, 50, 2, 100 * 3 + 50 * 2)
cheat = linprog([3, 2], A_eq=[[1, 1]], b_eq=[150], bounds=[(0, 100), (0, None)])
says("$u$ sheets at # USD, with $u \\le #$, and $v$ sheets at # USD. Minimize $#u + #v$ with $u + v = #$", 3, 100, 2, 3, 2, 150)
says("is $u = #$ and $v = #$, for # USD", *cheat.x, cheat.fun)
says("exist only after # expensive ones", 100)
says('"have we bought the first #?"', 100)

# --- Inequalities
says("such as $#x_1 + x_2 = #$ says", 2, 100)
says(r"such as $#x_1 + x_2 \le #$ allows", 2, 100)
says("For (#, #) the left side is #, which is at most #", 0, 0, 0, 100)
says("From $# < #$ follows $# > #$", 3, 5, -3, -5)
says(r"$x_1 + #x_2 \ge #$ is the same as $-x_1 - #x_2 \le #$", 2, 10, 2, -10)
says("At least # percent of the mixture", 40)
says(r"$x_1/(x_1 + x_2) \ge #$", 0.4)
says(r"$x_1 \ge #x_1 + #x_2$, or", 0.4, 0.4)
says(r"#x_1 - #x_2 \ge #", 1 - 0.4, 0.4, 0)
says("The equation $x_1 + x_2 + x_3 = #$ leaves two", 10)
says("minimize $x$ with $x > #$. What is the answer? Not #", 0, 0)
says(r"With $x \ge #$ there is one", 0)
says(r"Whole boxes with $x < #$ are $x \le #$. For hours, \"less than #\" may be $x \le #$. For almost all real purposes, $x \le #$".replace('\\"', '"'), 10, 9, 10, 9.99, 10)

# --- Sums
says("With two products you write $#x_1 + #x_2$. With # products", 40, 50, 500)
says("for each $j$ from # to $n$", 1)
says("With # plants and # shops, it stands for", 2, 3)

# --- Kinds of models
says(r"Minimize $#x_1 + #x_2$ with $x_1 + #x_2 \ge #$", 3, 5, 2, 10)
says("Minimize $x_1^2 + #x_2^2$ with $x_1 + x_2 = #$", 4, 1)
says(r"$x_1^2 + x_2^2 \le #$", 4)

ratio = linprog([-40, -50, 0], A_ub=[[1, 1, -20]], b_ub=[0], A_eq=[[2, 1, 10]], b_eq=[1])
says("The profit is $#x_1 + #x_2$ and the hours are $#x_1 + x_2 + #$, where # hours are needed for preparation in any case. At most # trips", 40, 50, 2, 10, 10, 20)
says(r"\frac{#x_1 + #x_2}{#x_1 + x_2 + #} \\ & \text{subject to} \\ & \quad x_1 + x_2 \le #, \quad x_1, x_2 \ge #", 40, 50, 2, 10, 20, 0)
says("so that the bottom becomes #", 1)
says(r"The bottom, times $t$, is $#z_1 + z_2 + #t$. The limit $x_1 + x_2 \le #$, times $t$, is $z_1 + z_2 \le #t$", 2, 10, 20, 20)
says(r"#z_1 + #z_2 \\ & \text{subject to} \\ & \quad #z_1 + z_2 + #t = # \\ & \quad z_1 + z_2 - #t \le # \\ & \quad z_1, z_2, t \ge #", 40, 50, 2, 10, 1, 20, 0, 0)
z1, z2, t = ratio.x
same([z1, z2, t], [0, 2 / 3, 1 / 30])
says("The best is $t = #$, $z_1 = #$ and $z_2 = #$. Divide by $t$, and you have $x_1 = #$ and $x_2 = #$", 1 / 30, 0, 2 / 3, 0, round(z2 / t, 6))
says(r"$#/# \approx #$ USD per hour. With # trips of the first kind it would be $#/# = #$", 1000, 30, -ratio.fun, 20, 800, 50, 16)
grid = max((40 * a + 50 * b) / (2 * a + b + 10) for a in range(21) for b in range(21 - a))
same(round(grid, 9), round(-ratio.fun, 9))

# --- Practice
says("at # USD she sells nothing. She has never tried # USD", 50, 50)
same(200 - 4 * 50, 0)
says('"# USD per poster" is the cost of *one more*. The average cost of # posters is # USD', 3, 100, cost(100) / 100)
says("with # plants and # shops is # lines", 40, 500, 40 * 500)
says(r"$x_1 \ge #(x_1 + x_2)$ to a ratio", 0.4)

# --- Exercises
def f(a, b): return 3 * a - 2 * a * b + 5


says("Is $f(x_1, x_2) = #x_1 - #x_1x_2 + #$ linear? Decide by walking from (#, #) to (#, #) and to (#, #)", 3, 2, 5, 0, 0, 1, 1, 2, 2)
says("The values are $f(#, #) = #$, $f(#, #) = # - # + # = #$ and $f(#, #) = # - # + # = #$. Two equal steps change the value by $#$ and then by $#$",
     0, 0, f(0, 0), 1, 1, 3, 2, 5, f(1, 1), 2, 2, 6, 8, 5, f(2, 2), f(1, 1) - f(0, 0), f(2, 2) - f(1, 1))
says("is $# - #x_2$. It is # when $x_2 = #$, and $#$ when $x_2 = #$", 3, 2, 3, 0, f(1, 5) - f(0, 5), 5)
says(r"does $\ln(x_1 - #) + \ln(# - x_2)$ exist", 2, 10)
says("So $x_1 - # > #$ and $# - x_2 > #$, that is, $x_1 > #$ and $x_2 < #$. Both must hold. For example, (#, #) gives $\\ln # + \\ln # = #$, while (#, #) does not", 2, 0, 10, 0, 2, 10, 3, 9, 3 - 2, 10 - 9, 0, 3, 11)
says(r"for instance $x_1 \ge #$ and $x_2 \le #$, and start inside, for instance at (#, #)", 2.001, 9.999, 3, 9)


def lateness(x, late, how): return how(max(late * (x - c), c - x) for c in (9, 13))


times = np.arange(8, 18.01, 0.1).round(1)
says("at # and at # o'clock. You choose one time $x$ for both, between # and #", 9, 13, 8, 18)
says(r"d_1 &\ge x - #, & d_1 &\ge # - x, \\ d_2 &\ge x - #, & d_2 &\ge # - x", 9, 9, 13, 13)
says(r"$# \le x \le #$. Every time from # to # is best, with a total of # hours", 8, 18, 9, 13, lateness(11, 1, sum))
same([lateness(x, 1, sum) for x in (9, 10, 13)], [4, 4, 4])
same(round(min(lateness(x, 1, sum) for x in times), 6), 4)
says("only the middle is best: $x = #$ and $d = #$", min(times, key=lambda x: lateness(x, 1, max)), lateness(11, 1, max))
says(r"Being late has slope # and being early slope #. So the lines are $d_1 \ge #(x - #)$, $d_1 \ge # - x$, $d_2 \ge #(x - #)$ and $d_2 \ge # - x$. The slopes rise from $#$ to #", 3, 1, 3, 9, 9, 3, 13, 13, -1, 3)
says("Between # and #, one hour later costs # for the first customer and saves # for the second. So $x = #$ is best, at a cost of #", 9, 13, 3, 1, min(times, key=lambda x: lateness(x, 3, sum)), lateness(9, 3, sum))
says(r"Three amounts satisfy $x_1 + x_2 + x_3 = #$ and $x_1, x_2, x_3 \ge #$", 10, 0)
says("and $x_3 = # - x_1 - x_2$ follows", 10)
says(r"(#, #, #), (#, #, #) and (#, #, #). The region is the triangle between them. Each side has the length $\sqrt{#^2 + #^2} \approx #$", 10, 0, 0, 0, 10, 0, 0, 0, 10, 10, 10, math.dist((10, 0, 0), (0, 10, 0)))
says("about # each", 10 / 3)
says("from $(#, #)$ to (#, #)? And from $(#, #)$ to $(#, #)$? What does this mean for a solver that looks for the smallest value with both variables between $#$ and #", -1, -1, 1, 1, -1, 1, 1, -1, -1, 1)
says("so $f = s^2$. That is a bowl: # at both ends and # in the middle", 1 * 1, 0)
says("That is a hill: $#$ at both ends and # in the middle", 1 * -1, 0)
says("although the value # is not the smallest", 0)
says("The smallest value is $#$, and it is reached at two separate places, $(#, #)$ and $(#, #)$", -1, 1, -1, -1, 1)

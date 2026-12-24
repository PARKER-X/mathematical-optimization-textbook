from fractions import Fraction
from math import ceil, cos, log, pi

import numpy as np
from book import given, same, says

lines = lambda name: open(f"../code/nonconvex-optimization/{name}.py.out", encoding="utf-8").read().splitlines()[1:]
near = lambda a, b, d=2: same(round(a, d), b)
pool, prove, curve = lines("pooling"), lines("prove_it"), lines("any_curve")

for row in ("| Farm A | 3 % | 6 USD |", "| Farm B | 1 % | 13 USD |", "| Farm C | 2 % | 10 USD |", "| Drink X | 2.5 % | 9 USD | 100 units |", "| Drink Y | 1.5 % | 15 USD | 200 units |"):
    given(row, "the story")
assert pool[0] == "181 of 200 local searches end at 750" and pool[1] == "the other 19 end between 0 and 125"
says("stops at a profit of # USD. The other one starts from an empty sheet, and the solver stops at # USD", 125, 750)
given("at least 10 m apart", "an example"), given("Haverly's paper of 1978", "the source")
says("If $q$ is # %, one start is nearly hopeless, but # starts miss", 5, 60), given("(1 - q)^K", "a formula")
says("#^{60} = #", 0.95, round(0.95**60, 3)), says("succeed with more than # %", 95), given(r"about $\frac{3}{q}$ starts give 95 %", "ln 20 is about 3")
assert 1 - 0.95**60 > 0.95 and abs(log(20) - 3) < 0.01
says("the range in each of # directions, it covers $#$ of the whole", 10, Fraction(1, 1024)), same(2**10, 1024)
table = {float(row.split("%")[0]): float(row.split(":")[1]) for row in pool[3:]}
assert max(table, key=table.get) == 1.5 and table[2.5] == 125 and table[2] == table[1.75] == 0 and table[3] < 125
says("a hill at # %, a small hill at # %", 1.5, 2.5), given("no peak at 1.62 %", "an example"), given("The peak at 1.62 % does not exist", "an example"), given("In a real plant with 20 tanks", "an example")

# The proof by hand
says("the tank has at least # % sugar, or at most # %", 2, 2), says("*At least # %.* Then the tank and the pipe both have # % or more. Nothing you mix from them has # %", 2, 2, 1.5)
says("Drink X sells at most # units", 100)
sweet, fine = 0.75 * 6 + 0.25 * 13, 0.25 * 6 + 0.75 * 13
same(0.75 * 3 + 0.25 * 1, 2.5), same(0.25 * 3 + 0.75 * 1, 1.5)
says(r"as much sugar as allowed: # % is three parts A and one part B, which costs $# \times # + # \times # = #$. The gain is # per unit. *Nothing in this half is above #", 2.5, 0.75, 6, 0.25, 13, sweet, 9 - sweet, 100 * (9 - sweet))
says(r"*At most # %.* A mix of A and B with at most # % costs at least $# \times # + # \times # = #$, and C costs #, more", 2, 2, 0.5, 6, 0.5, 13, 9.5, 10)
says("Drink X sells for #, so it brings nothing. Drink Y sells at most # units. Its cheapest mix with # % is", 9, 200, 1.5)
says(r"three parts B: $# \times # + # \times # = #$. The gain is # per unit. *Nothing in this half is above #", 0.25, 6, 0.75, 13, fine, 15 - fine, 200 * (15 - fine))
says("We have a plan with #", 750)
assert "1.00 to 2.00: no plan above 750.00" in prove[2] and "2.00 to 3.00: no plan above 125.00" in prove[3] and prove[4].endswith("after 1 split: 750.00")
says("Before the split, it could only say #", float(prove[1].split()[-1]))


def planes(x, y, xl, xu, yl, yu):
    return [xl * y + yl * x - xl * yl, xu * y + yu * x - xu * yu], [xu * y + yl * x - xu * yl, xl * y + yu * x - xl * yu]


given(r"Inside the box, $x - x_L \ge 0$ and $y - y_L \ge 0$. So the product of the two is at least 0", "a formula")
given(r"(x - x_L)(y - y_L) \ge 0. $$", "a formula"), given(r"From $(x_U - x)(y_U - y) \ge 0$ comes", "a formula"), given(r"From $(x_U - x)(y - y_L) \ge 0$ and $(x - x_L)(y_U - y) \ge 0$", "a formula")
given("McCormick's paper of 1976", "the source")
low, high = planes(2, 3, 0, 4, 0, 5)
says("Let $x$ be between # and #, and $y$ between # and #. At the point $(#, #)$ the product is #", 0, 4, 0, 5, 2, 3, 6)
says(r"the first plane gives #. The second gives $# \times # + # \times # - # = #$", low[0], 4, 3, 5, 2, 20, low[1])
says(r"*Above:* $# \times # = #$ and $# \times # = #$", 4, 3, high[0], 5, 2, high[1])
says("may be anything from # to #. That", max(low), min(high))
low, high = planes(2, 3, 0, 2, 0, 5)
says(r"the range of $x$ at #. In the left half, $x$ is between # and #. The second plane below gives $# \times # + # \times # - # = #$, and the first one above gives $# \times # = #$", 2, 0, 2, 2, 3, 5, 2, 10, low[1], 2, 3, high[0])
rng = np.random.default_rng(3)
for _ in range(300):
    xl, yl = rng.uniform(-3, 3, 2)
    dx, dy, u, v = rng.uniform(0, 1, 4) * [4, 4, 1, 1]
    x, y = xl + u * dx, yl + v * dy
    low, high = planes(x, y, xl, xl + dx, yl, yl + dy)
    assert max(low) <= x * y + 1e-9 <= min(high) + 2e-9 and x * y - max(low) <= dx * dy / 4 + 1e-9 and min(high) - x * y <= dx * dy / 4 + 1e-9
given(r"never more than $\frac{1}{4}d_x d_y$ below", "the theorem"), given("in its range, from 0 to 1, and", "a definition")
given(r"the two distances to the lower planes are $uv\,d_x d_y$ and $(1 - u)(1 - v)\,d_x d_y$", "a formula")
given(r"Now $u(1 - u) \le \frac{1}{4}$, and the same holds for $v$. So the product of $uv$ and $(1 - u)(1 - v)$ is at most $\frac{1}{16}$. Two numbers with such a product cannot both be above $\frac{1}{4}$. For the upper planes, exchange $v$ and $1 - v$", "computed in the head")

given(r"Its second derivative is $2\alpha$", "a derivative"), given(r"$\alpha = \frac{m}{2}$ is", "a formula"), given("published in 1995", "the source"), given(r"$-\alpha\frac{d^2}{4}$", "a formula")
value = lambda row: float(row.split()[-1])
says("The walk from # finds the right valley, with the value #,", 0.5, value(curve[0]))
assert 0.45 < value(curve[1]) / value(curve[0]) < 0.55
given(r"What about $e^{xy} + x^2 \le 4$", "an example"), given(r"w_2 + w_3 &\le 4", "an example")
says(r"We know $e^{w_1} + x^2 \le #$, and somebody gave $x$ the limits $#$ and $#$", 4, -10, 10)
says(r"So $x^2 \le #$, and $x$ lies between $#$ and $#$", 4, -2, 2), same(20 / 4, 5)
says(r"So $e^{w_1} \le #$, and $w_1 = xy$ is at most $\ln # = #$", 4, 4, round(log(4), 3))
says("A profit of # is only possible with a share of at most # %. For #, repeating it a few times leaves only # % to # %", 400, float(prove[5].split()[-1]), 700, float(prove[6].split()[-3]), float(prove[6].split()[-1]))

given("Minimize $x^4 - 8x^2$. Here $g = x^4$ and $h = 8x^2$", "the example")
given(r"the tangent of $-8x^2$ has the slope $-16x_k$. So we minimize $x^4 - 16x_k\,x$. Its slope is zero where $4x^3 = 16x_k$", "derivatives"), given(r"x_{k+1} = \sqrt[3]{4x_k}", "a formula")
points = [1.0]
for _ in range(40):
    points.append((4 * points[-1]) ** (1 / 3))
f = lambda x: x**4 - 8 * x * x
says("*From* $x = #$: #, #, #, and on toward #. The values are $#$, $#$, $#$, $#$, and in the end $#$", 1, *(round(p, 3) for p in points[1:4]), round(points[-1], 6), f(1), *(round(f(p), 2) for p in points[1:4]), round(f(points[-1]), 6))
says("from $#$ it goes to $#$, and from # it does not move at all, although # is", -1, -2, 0, 0)

given("has 30 products of flow and quality. After one hour, the global solver reports a plan with a gap of 100 %", "the story")
low, high = planes(2, 3, 0, 1e6, 0, 1e6)
says("both variables got # and #.", 0, 1000000)
says("At the point $(#, #)$, the lower planes give #. The upper ones give # and #. So the relaxation believes that $# \\times #$ is anything between # and two million", 2, 3, max(low), *high, 2, 3, 0)
says("To come from a million to #, you need about # splits", 4, round(np.log2(1e6 / 4)))
says("carries at most #, and the quality is at most #", 4, 5), says("the planes say # to # before the first split", 2, 10)
for words in ("A local solver from 20 starts", '"At most 2 % from the best possible" is', "before 0 %", '"At most 3 % from the best possible", and "Best of 40 tries', "If a price changes by 1 %"):
    given(words, "an example")
says("The tank fits into a test: # with a share of # %. If one day your product says #", 750, 1.5, 125)
given(r"$(x - x_L)(y - y_L) \ge 0$, and leave", "a formula")

# Exercises
given("Minimize $(x_1 - 1)^2 + (x_2 - 2)^2$ such that $x_1x_2 = 0$", "the exercise"), says("the squared distance to $(#, #)$", 1, 2)
goal = lambda x, y: (x - 1) ** 2 + (y - 2) ** 2
says("$x_2 = #$, the nearest point is $(#, #)$ with the value #", 0, 1, 0, goal(1, 0)), says("$x_1 = #$, the nearest point is $(#, #)$ with the value #", 0, 0, 2, goal(0, 2))
says("At $(#, #)$, the slope of the goal is $(#, #)$ and the slope of the limit $x_1x_2$ is $(#, #)$. They balance with the multiplier #", 1, 0, 0, -4, 0, 1, 4)
says("with a chance of # %. How many starts do you need for a chance of at least # %? And of # %? You did # starts, and # of them", 10, 95, 99, 100, 40)
need = [log(share) / log(0.9) for share in (0.05, 0.01)]
says("All miss with $#^K$. For # %, this must be at most #", 0.9, 95, 0.05), given(r"\frac{\ln 0.05}{\ln 0.9}", "a formula"), given(r"\frac{\ln 0.01}{\ln 0.9}", "a formula")
says("= #$, so # starts. For # %", round(need[0], 1), ceil(need[0]), 99), says("= #$, so # starts. *The", round(need[1], 1), ceil(need[1]))
says("*The # starts* say", 100), says("a chance of # %, you would have missed it with $#^{100} = #$", 1, 0.99, round(0.99**100, 3))
says("A flow $x$ is between # and #, and a price $y$ is between # and #", 2, 6, 1, 3), says("What do they say at $(#, #)$", 4, 2)
given(r"$w \ge 2y + x - 2$ and $w \ge 6y + 3x - 18$", "checked next"), given(r"$w \le 6y + x - 6$ and $w \le 2y + 3x - 6$", "checked next")
for x, y in rng.uniform(1, 6, (20, 2)):
    same([round(v, 9) for side in planes(x, y, 2, 6, 1, 3) for v in side], [round(v, 9) for v in (2 * y + x - 2, 6 * y + 3 * x - 18, 6 * y + x - 6, 2 * y + 3 * x - 6)])
low, high = planes(4, 2, 2, 6, 1, 3)
says("*At* $(#, #)$: below, $# + # - # = #$ and $# + # - # = #$. Above, $# + # - # = #$ and $# + # - # = #$. The true product is #", 4, 2, 4, 4, 2, low[0], 12, 12, 18, low[1], 12, 4, 6, high[0], 4, 12, 6, high[1], 8)
says(r"The sides are # and #, so it is $# \times # \times # = #$", 4, 2, Fraction(1, 4), 4, 2, 2)
says(r"$x + y \le #$, with $x$ between # and # and $y$ between # and #", 4, 0, 3, 0, 3), says("Then split $x$ at # and compare it with the plan $(#, #)$", 2, 2, 2)
from scipy.optimize import linprog


def hope(xl, xu, yl, yu):
    return -linprog([0, 0, -1], A_ub=[[1, 1, 0], [-yl, -xu, 1], [-yu, -xl, 1]], b_ub=[4, -xu * yl, -xl * yu], bounds=[(xl, xu), (yl, yu), (None, None)]).fun


given(r"are $w \le 3y$ and $w \le 3x$. Together, $2w \le 3(x + y) \le 12$", "computed next"), says(r"So $w \le #$. The plan $(#, #)$ has #. The gap is #", round(hope(0, 3, 0, 3), 6), 2, 2, 4, 2)
says("$x$ from # to #: the planes are", 0, 2), given(r"the planes are $w \le 2y$ and $w \le 3x$", "computed next"), given(r"$\frac{w}{2} + \frac{w}{3} \le x + y \le 4$", "computed in the head"), says(r"So $w \le #$. *Right", round(hope(0, 2, 0, 3), 6))
says(r"$x$ from # to #: now $y \le #$, because $x + y \le #$", 2, 3, 2, 4), says("With $y$ from # to #, the planes", 0, 2), given(r"$w \le 3y$ and $w \le 2y + 2x - 4$", "computed next"), says(r"gives $w \le # \times # - # = #$", 2, 4, 4, round(hope(2, 3, 0, 2), 6))
says("with a bound of # instead of #", 4.8, 6)
given(r"on the box from 0 to $2\pi$", "the exercise"), given(r"$f(x) + \alpha\,x(x - 2\pi)$", "the exercise")
given(r"which is at least $-1$. So $2\alpha \ge 1$, and $\alpha = \frac{1}{2}$", "computed in the head")
given(r"-\frac{1}{2}\pi^2", "a formula"), says(r"\pi^2 = #$. The bowl has the value $# - # = #$, while the curve is at $#$", round(-pi * pi / 2, 2), -1, 4.93, round(cos(pi) - pi * pi / 2, 2), -1)
given(r"-\frac{1}{2} \times \frac{\pi^2}{4}", "a formula"), says(r"\frac{\pi^2}{4} = #$, a quarter", round(-pi * pi / 8, 2))

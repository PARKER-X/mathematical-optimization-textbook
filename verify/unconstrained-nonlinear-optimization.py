from math import exp, log, sqrt

import numpy as np
from book import given, same, says

lines = lambda name: open(f"../code/unconstrained-nonlinear-optimization/{name}.py.out", encoding="utf-8").read().splitlines()[1:]


def profit(p):
    return (p - 1) * 600 / (1 + exp(p - 3))


def slope(p):
    s = 1 / (1 + exp(p - 3))
    return 600 * s * (1 - (p - 1) * (1 - s))


def bend(p, h=1e-5):
    return (slope(p + h) - slope(p - h)) / (2 * h)


says("A cup costs # USD to make", 1)
given(r"$\frac{600}{1 + e^{p - 3}}$ a day", "the curve"), given(r"f(p) = (p - 1)\,\frac{600}{1 + e^{p - 3}}", "the curve")
says("At # USD it is zero. At # USD it is #. Somewhere", 1, 6, round(profit(6)))
same(profit(1), 0)
given(r"let $s = \frac{1}{1 + e^{p-3}}$", "the curve"), given("Its slope is $-s(1 - s)$", "a formula")
given(r"f'(p) = 600\,s\,\bigl(1 - (p - 1)(1 - s)\bigr)", "the slope")
for p in (1.5, 3.3, 5):
    same(round(slope(p), 4), round((profit(p + 1e-6) - profit(p - 1e-6)) / 2e-6, 4))
says(r"It is zero if $(p - #)(# - s) = #$. At $p = #$ we have $s = #$ and $# \times # = #$. The best price is # USD. The kiosk sells # cups and earns # USD", 1, 1, 1, 3, 0.5, 2, 0.5, 1, 3, 300, 600)
same([slope(3), profit(3), 600 / (1 + exp(0))], [0, 600, 300])

for words in (r"Then $\nabla f(x^*) = 0$.", r"+ \tfrac{1}{2}\,d^\top H d + r(d)", r"Let $\nabla f(x^*) = 0$ and let the second", r"Let $m > 0$ be", r"smaller than $\frac{1}{4}m\|d\|^2$ when $d$ is short enough. So $f(x^* + d) \ge f(x^*) + \frac{1}{4}m\|d\|^2$", r"by $\frac{1}{2}\lambda t^2 + r(tv)$"):
    given(words, "a formula")
says("with an eigenvector $v$ of length #", 1), says("*Part #.* Let", 1), says("*Part #.* If", 2), says("*Part #* uses", 3)
says("at the point #. In all three cases the slope is # and the bend is # too", 0, 0, 0)
says("$x^3$ is $#$ at $#$ and $#$ at $#$", round((-0.1) ** 3, 3), -0.1, round(0.1**3, 3), 0.1)
given(r"Write the bend as $ax^2 + 2bxy + cy^2$ and complete the square, for $a \ne 0$", "a formula")
given(r"if $a > 0$ and $ac - b^2 > 0$. If $ac - b^2 < 0$", "a formula")
rng = np.random.default_rng(1)
for a, b, c, x, y in rng.normal(size=(20, 5)):
    same(round(a * x * x + 2 * b * x * y + c * y * y, 6), round(a * (x + b / a * y) ** 2 + (a * c - b * b) / a * y * y, 6))

bowl = lambda x, y: x * x + 2 * y * y - 4 * x - 8 * y + 15
given("Minimize $f(x_1, x_2) = x_1^2 + 2x_2^2 - 4x_1 - 8x_2 + 15$", "the example")
says("$#x_1 - # = #$ and $#x_2 - # = #$, so the only flat place is $(#, #)$", 2, 4, 0, 4, 8, 0, 2, 2)
says("The second derivatives are # and #, and the mixed one is #. Both", 2, 4, 0)
says("with the value $# + # - # - # + # = #$", 4, 8, 8, 16, 15, bowl(2, 2))
says("$f = (x_1 - #)^2 + #(x_2 - #)^2 + #$. Squares are never negative, so # is", 2, 2, 2, 3, 3)
for x, y in rng.normal(size=(20, 2)):
    same(round(bowl(x, y), 9), round((x - 2) ** 2 + 2 * (y - 2) ** 2 + 3, 9))
given(r"every quadratic function $\frac{1}{2}x^\top Qx - b^\top x$", "a formula"), given(r"by exactly $\frac{1}{2}d^\top Qd$", "a formula")

given("the cost $x^2 + 3xy + y^2$ above the present cost. The present design is $(0, 0)$", "the example")
given("the cost is $t^2 - 3t^2 + t^2 = -t^2$", "computed next")
says("With $t = #$, the design costs # less", 2, -(2 * 2 + 3 * 2 * -2 + 2 * 2))
says("$a = #$, $b = #$, $c = #$, so $ac - b^2 = # - # = #$", 1, 1.5, 1, 1, 2.25, 1 - 1.5**2)
says("The bends are $# + # = #$ along $(#, #)$ and $# - # = #$ along $(#, #)$", 1, 1.5, 2.5, 1, 1, 1, 1.5, -0.5, 1, -1)
same([float(v) for v in np.linalg.eigvalsh([[1, 1.5], [1.5, 1]])], [-0.5, 2.5])

flat = [row for row in lines("flat_points")]
assert len(flat) == 3 and [r.split()[-1] for r in flat] == ["nearby", "saddle", "nearby"]
given(r"x^4 - 4x^2 + x + \bigl(y - \tfrac{x}{2}\bigr)^2", "the surface"), given(r"only for $y = \frac{x}{2}$", "algebra")
says("starts from # random places", 40)
value = lambda row: float(row.split("value")[1].split()[0])
says("The left valley is deeper, $#$ against $#$", round(value(flat[0]), 2), round(value(flat[2]), 2))
given("the slope in $x$ is $4x^3 - 8x + 1$, and a polynomial of degree 3", "algebra")
same(sorted(round(float(r.real), 4) for r in np.roots([4, 0, -8, 1])), [float(r[1:8]) for r in flat])
says("falls for ever and never reaches #", 0)

given("$2^k$ times shorter", "halving k times"), given(r"put the points at $1 - g$ and $g$", "a formula"), says("Let the piece have length #", 1)
says(r"runs from # to $g$. Its right inner point should be at $g \cdot g$. The old point there is at $# - g$", 0, 1)
given("g^2 = 1 - g", "the equation"), given(r"g = \frac{\sqrt{5} - 1}{2} \approx 0.618", "computed next")
g = (sqrt(5) - 1) / 2
same([round(g, 3), round(g * g, 12)], [0.618, round(1 - g, 12)])
says("Every value shortens the piece by # percent", round((1 - g) * 100))
given(r"$f'(x^*) = 0$ and $f''(x^*) \ne 0$", "a formula"), given("0 = {}&f'(x_k)", "a formula"), given(r"+ \tfrac{1}{2}f'''(\xi)", "a formula")
given(r"\frac{f'''(\xi)}{2f''(x_k)}", "a formula"), given("If $Ce_0 < 1$", "a formula")
says("An error of # becomes about #, then #", 0.01, 0.0001, 0.00000001)

run = lines("price")
width = lambda row: float(row.split()[-1]) - float(row.split()[-3])
says("they know the price to # and # USD", round(width(run[4]), 2), round(width(run[9]), 2))
newton = [float(r.split()[-1]) for r in run[10:14]]
says("*Newton* is at #, then #, then #.", round(newton[0], 3), round(newton[1], 5), newton[2])
says("After # values it is done", int(run[14].split()[-1]))


def walk(p, steps):
    path = []
    for _ in range(steps):
        p -= slope(p) / bend(p)
        path.append(round(p, 2))
    return path


says("has a price of # USD today", 5)
says("The next prices are #, #, # and #. The program gets farther and farther away from #", *walk(5, 4), 3)
says("At # USD the slope is $#$: a lower price is better. But the bend is $+#$", 5, round(slope(5)), round(bend(5)))
says("*From # USD* the bend has the right sign, but it is weak. So the step is far too long: #, #, #, #", 4, *walk(4, 4))
assert bend(4) < 0

given(r"$\sum_i w_i\frac{x - h_i}{\|x - h_i\|} = 0$", "a formula")
kiosk = lines("kiosk")
says("With # people in the fourth home", 40)
assert "40 10]" in kiosk[8] and "(9.00, 9.00)" in kiosk[10]
says("For the coffee, # may be such a point, if people see # as", 2.99, 3.00)

given(r"about $600 - 150\,(p - 3)^2$", "computed next")
same(round(bend(3)), -300)
says("With # instead of #, a price that is # percent wrong, the profit is #, only # percent less", 3.30, 3.00, 10, round(profit(3.3)), round((1 - profit(3.3) / 600) * 100))
given("holds about 16 digits", "double precision"), given("one part in $10^8$, the value changes by about one part in $10^{16}$", "the square"), given("about 8 digits of the position. If you ask for 12", "half of the digits")
says("A slope of # is small", 0.001)
says("may only be between # and #, the best price is #", 1, 2.50, 2.50)
assert slope(2.5) > 0
says("almost level between # and # can choose", 2.80, 3.20)
assert min(profit(2.8), profit(3.2)) > 0.985 * 600
given('better service than "3.0000"', "a manner of writing"), given("at most 1 percent of the profit is lost", "a choice")
says("A price of # should be impossible", walk(5, 4)[-1]), says("between, say, # and #. If", 2.50, 3.50)

given("$f(x) = x^3 - 6x^2 + 9x + 1$ and say", "the exercise")
given("$f'(x) = 3x^2 - 12x + 9 = 3(x - 1)(x - 3)$. It is zero at $x = 1$ and $x = 3$", "computed next"), given("$f''(x) = 6x - 12$", "computed next")
cubic = lambda x: x**3 - 6 * x * x + 9 * x + 1
same([3 - 12 + 9, 27 - 36 + 9], [0, 0])
says("At # it is $#$, so this is a highest point nearby, with $f(#) = #$. At # it is $#$, so this is a lowest point nearby, with $f(#) = #$", 1, -6, 1, cubic(1), 3, 6, 3, cubic(3))
says("Already $f(#) = #$ is lower than #", -1, cubic(-1), 1)
given("is $(0, 0)$ for $f(x, y) = x^2 + 4xy + y^2$", "the exercise"), given(r"$(2x + 4y,\ 4x + 2y)$ is zero at $(0, 0)$", "computed in the head")
says(r"The second derivatives are #, # and #. The determinant is $# \times # - # \times # = #$", 2, 4, 2, 2, 2, 4, 4, -12)
says("The eigenvalues are $# + # = #$ along $(#, #)$ and $# - # = #$ along $(#, #)$. To", 2, 4, 6, 1, 1, 2, 4, -2, 1, -1)
same([float(v) for v in np.linalg.eigvalsh([[2, 4], [4, 2]])], [-2, 6])
given("the value is $6t^2$. With $x = t$ and $y = -t$ it is $-2t^2$", "computed in the head"), says("Along $(#, #)$ the function falls without end", 1, -1)
says("the points $(#, #)$ and $(#, #)$, in the sense", 1, 2, 3, 4)
given("$L(w) = (w - 2)^2 + (3w - 4)^2 = 10w^2 - 28w + 20$", "computed next")
same(np.polyfit([0, 1, 2], [(w - 2) ** 2 + (3 * w - 4) ** 2 for w in (0, 1, 2)], 2).round(9).tolist(), [10, -28, 20])
says("$L'(w) = #w - # = #$, so $w = #$. The bend is # everywhere", 20, 28, 0, 1.4, 20)
says("at a distance of # and the second at $#$. The sum of squares is $# + # = #$", 0.6, -0.2, 0.36, 0.04, 0.4)
same([round(2 - 1.4, 9), round(4 - 4.2, 9)], [0.6, -0.2])
says("The errors $(#, #)$ are perpendicular to the data $(#, #)$: $# - # = #$", 0.6, -0.2, 1, 3, 0.6, 0.6, 0)
says("in a range of # degrees. You want to know it to a range of # degree", 50, 1)
given(r"$50 \times 0.618^k \le 1$, so $k \ge \frac{\ln 50}{\ln 1.618} \approx 8.1$", "computed next")
same([round(log(50) / log(1.618), 1), 50 * g**9 <= 1 < 50 * g**8], [8.1, True])
says("That is # steps. The first step needs two runs, every other one needs one: # runs", 9, 10)
given(r"$50 / 2^k \le 1$, so $k = 6$ steps", "computed next")
assert 50 / 2**6 <= 1 < 50 / 2**5
says("with two runs each: # runs", 12)
homes = [1, 2, 4, 9, 14]
says("at #, #, #, # and #. Where should the kiosk be so that the sum of the distances is least? Prove it. What changes if the last home moves from # to #", *homes, 14, 50)
total = lambda x: [abs(x - h) for h in homes]
says("Left of # there are", 4), says("Right of # it is", 4)
says("The function falls up to # and rises after it. So # is the best place, with $# + # + # + # + # = #$", 4, 4, *total(4), sum(total(4)))
says("The average is #, with $# + # + # + # + # = #$", sum(homes) / 5, *total(6), sum(total(6)))
says("*If the last home moves to #,* the count of homes on each side of # is the same. So the kiosk stays. The average moves to #", 50, 4, (16 + 50) / 5)

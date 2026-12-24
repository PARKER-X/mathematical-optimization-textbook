import math

import numpy as np
from scipy.optimize import minimize, minimize_scalar

from book import given, same, says

rng = np.random.default_rng(1)
says(r"any $\lambda$ between # and #", 0, 1)
says(r"& f(\lambda x + (# - \lambda)y) \\ & \quad \le \lambda f(x) + (# - \lambda)f(y)", 1, 1)
given(r"whenever $x \ne y$ and $0 < \lambda < 1$", "a definition")
given("*From 1 to 2.*", "numbers of the tests"), given("*From 2 to 1.*", "numbers of the tests")
given("*From 3 to 2.*", "numbers of the tests"), given("*From 2 to 3.*", "numbers of the tests")
given(r"Let $z = \lambda x + (1 - \lambda)y$. The tangent", "a mixture")
given(r"Take $\lambda$ times the first inequality and $1 - \lambda$ times the second", "a mixture")
given(r"& \lambda f(x) + (1 - \lambda)f(y) \ge f(z)", "a mixture")
given(r"+ \nabla f(z)^T(\lambda x + (1 - \lambda)y - z)", "a mixture")
given(r"plus $\frac{1}{2}d^T\nabla^2f(z)d$", "Taylor's formula")
says("Suppose that $d^T\\nabla^2f(x)d < #$ for some", 0)


def R(x): return 100 * math.log(1 + x)
def tangent(x): return R(4) + 100 / 5 * (x - 4)


says(r"brings $R(x) = #\ln(# + x)$ new customers", 100, 1)
says("The first derivative is $#/(# + x)$. It is positive, so more money always helps. The second is $#/(# + x)^2$", 100, 1, -100, 1)
says("At $x = #$ the value is about # and the slope #. The tangent", 4, round(R(4)), 100 / 5)
says(r"So with # thousand dollars we get at most $# + # \times # = #$ customers. The true number is about #. If somebody promises #", 9, 161, 5, 20, round(tangent(9)), round(R(9)), 300)
for x in np.linspace(0, 20, 50):
    assert R(x) <= tangent(x) + 1e-9

says(r"\quad \le (# - t)f(x) + tf(y) < f(x)", 1)
says("& f((# - t)x + ty)", 1)
says("This holds for every small $t > #$", 0)
says(r"The tangent test says $f(y) \ge f(x) + #$", 0)

# --- The village
def cost(p): return (p[0] - 0.5) ** 2 + 4 * p[1] ** 2


says("at least # km away from the village at $(#, #)$. Close to the village, at $(#, #)$, is the main customer. The cost of a place is $(x - #)^2 + #y^2$", 2, 0, 0, 0.5, 0, 0.5, 4)
says("The points $(#, #)$ and $(#, #)$ are allowed", 2, 0, -2, 0)
hole = {"type": "ineq", "fun": lambda p: p[0] ** 2 + p[1] ** 2 - 4}
ends = [minimize(cost, s, constraints=hole, method="SLSQP") for s in ((3, 1), (-3, 1))]
says("it finds $(#, #)$ with cost #. Started in the west, it finds $(#, #)$ with cost #", *(ends[0].x.round(4) + 0.0), round(ends[0].fun, 6), *(ends[1].x.round(4) + 0.0), round(ends[1].fun, 6))
says("Close to $(#, #)$ there is nothing better", -2, 0)
angles = np.linspace(math.pi - 0.3, math.pi + 0.3, 101)
for r in np.linspace(2, 2.3, 10):
    assert min(cost((r * math.cos(t), r * math.sin(t))) for t in angles) >= 6.25 - 1e-9
says(r"Demand $x \ge #$ in one problem and $x \le #$", 2, -2)

# --- Averages
says("not negative and add up to #, $$", 1)
given(r"because $\sum_i \lambda_i(x_i - m) = m - m = 0$", "the proof")
says("staff for # calls an hour. Each call above that costs # USD, because an outside company takes it. On average there are # calls", 100, 15, 100)
overflow = [15 * max(d - 100, 0) for d in (80, 120)]
says(r"Half of the hours have # calls, and the other half have #. In the quiet hours nothing is paid. In the busy ones it is $# \times # = #$ USD. On average that is # USD an hour", 80, 120, 20, 15, overflow[1], np.mean(overflow))
same(np.mean([80, 120]), 100)
says(r"The cost $#\max(d - #, #)$ is convex", 15, 100, 0)
says("Here it is # against #", 0, np.mean(overflow))

# --- Building
given("For a function with 200 variables", "a size")
given(r"and $-\ln x$ for $x > 0$", "a condition"), given("$1/x$ for $x > 0$", "a function")
says(r"for numbers $a, b \ge #$", 0)
given(r"Let $z = \lambda x + (1 - \lambda)y$. 1.", "a mixture")
given(r"Then $f(z) \le \lambda f(x) + (1 - \lambda)f(y)$, and this", "a mixture")
says(r"The wages $\max(#h, #h - #)$", 20, 30, 400)
says("The plans with $x^2 = #$ are $#$ and #, and", 4, -2, 2)
given(r"$\sqrt{1 + x^2}$ is convex", "tried below")
says("as the length of the vector $(#, x)$", 1)
for f, low, high in [(lambda x: math.sqrt(1 + x * x), -5, 5), (lambda x: 1 / x, .1, 5), (lambda x: -math.log(x), .1, 5), (math.exp, -3, 3), (lambda x: x**4, -2, 2)]:
    for x, y, t in zip(rng.uniform(low, high, 500), rng.uniform(low, high, 500), rng.random(500)):
        assert f(t * x + (1 - t) * y) <= t * f(x) + (1 - t) * f(y) + 1e-9
given(r"at most $\lambda b + (1 - \lambda)b = b$", "a mixture")
says('"The distance is at most #" is a disk, and that is convex. "The distance is at least #" is a hole', 2, 2)
says("Between # and # lies #, and that", 0, 1, 0.5)

# --- Subgradients
says("For $|x|$ at #, every line through the origin with a slope between $#$ and # does", 0, -1, 1)
says("Put $g = #$ into", 0)
shops = [1, 2, 3, 7, 14]


def pulls(x):
    fixed = sum(np.sign(x - s) for s in shops)
    free = shops.count(x)
    return fixed - free, fixed + free


says("at kilometers #, #, #, # and # wanted", *shops)
says("the shop in the middle, at #. Here", 3)
says("At $x = #$, the two shops on the left pull with slope # each, and the two on the right with $#$ each. Together that is #. The shop at # itself has a corner there, and contributes any slope between $#$ and #. So the possible slopes are all numbers from $#$ to #, and zero is among them. Since the function is convex, # is the best",
     3, 1, -1, 0, 3, -1, 1, *pulls(3), 3)
says("At $x = #$ there is one shop on the left and three on the right. That gives $# - # = #$, plus something between $#$ and #. Zero is not possible, so # is not the best", 2, 1, 3, -2, -1, 1, 2)
same(pulls(2), (-3, -1))
says("has $a^T(x - q) > #$. Then", 0)
given(r"with the right side $a^Tq + \frac{1}{2}a^Ta$", "halfway")

# --- Strong convexity
says("with the number $m > #$ if", 0)
given(r"+ \frac{m}{2}\|y - x\|^2$. Not only", "Taylor's formula")
given(r"$f(x) - \frac{1}{2m}\|\nabla f(x)\|^2$", "tried below")
for m, s in ((2, 0.1), (5, 3)):
    assert math.isclose(minimize_scalar(lambda t: s * t + m / 2 * t * t).fun, -s * s / (2 * m), rel_tol=1e-6)
says("So if $m = #$ and the gradient has length #, the present value is at most $#/# = #$ above", 2, 0.1, 0.1**2, 2 * 2, 0.1**2 / 4)
given(r"a small term such as $0.001\|x\|^2$", "an example of a small number")
says("a real dent at #, very narrow, and # chords missed it", 2, 20000)

given('"within 1 percent of the best", or "best of 20 attempts"', "example sentences")
says("although its second derivative is zero at #?", 0)

# --- Exercises
says("(a) $#f + #g$, (b) $f - g$, (c) $\\max(f, g)$, (d) $\\min(f, g)$, (e) $f(#x - #)$", 3, 5, 2, 7)
says("With $f = #$ and $g = x^2$", 0)
def smaller(x): return min((x - 1) ** 2, (x + 1) ** 2)


says("Take $f = (x - #)^2$ and $g = (x + #)^2$. At $x = #$ and at $x = #$ the smaller value is #, and at # it is #. The chord between the two ends has height #", 1, 1, 1, -1, smaller(1), 0, smaller(0), smaller(-1))
says(r"by $x^2 + y^2 \le #$, by $x^2 + y^2 = #$ and by $x^2 + y^2 \ge #$", 4, 4, 4)
says("a disk with radius #", math.sqrt(4))
says("The points $(#, #)$ and $(#, #)$ belong to it, and $(#, #)$ between", 2, 0, -2, 0, 0, 0)
says("write the tangent at $x = #$. Check the tangent test at $y = #$. How large is the difference in general? Now let somebody tell you only that a convex function has $f(#) = #$ and slope # there. What can you say about $f(#)$ and about $f(#)$", 1, 3, 1, 1, 2, 3, 0)
says("The tangent is $# + #(y - #) = #y - #$. At # it gives #, and $f(#) = #$. The test passes with a difference of #", 1, 2, 1, 2, 1, 3, 2 * 3 - 1, 3, 9, 9 - 5)
says("In general, $y^2 - (#y - #) = (y - #)^2$", 2, 1, 1)
says(r"the value and the slope at #, the tangent test still holds. So $f(#) \ge #$ and $f(#) \ge #$", 1, 3, 2 * 3 - 1, 0, 2 * 0 - 1)


def h(x): return 2 * x * x + math.exp(x) - 8 * x


low = minimize_scalar(h, bounds=(0, 3), method="bounded", options={"xatol": 1e-10})
says(r"Take $f(x) = #x^2 + e^x$ for $x \ge #$", 2, 0)
says(r"minimizes $h(x) = #x^2 + e^x - #x$ over all $x \ge #$ stops at $x = #$", 2, 8, 0, 1.3)
says(r"$f''(x) = # + e^x$. For $x \ge #$ the second part is at least #, and it is # at #. So $m = #$", 4, 0, 1, 1, 0, 4 + 1)
says(r"At # its slope is $# + e^{1.3} - # \approx #$", 1.3, 4 * 1.3, 8, 4 * 1.3 + math.exp(1.3) - 8)
says(r"at most $#^2/(# \times #) \approx #$ above", 0.869, 2, 5, 0.869**2 / 10)
says(r"near $x \approx #$, and there the value is about # lower", low.x, h(1.3) - low.fun)
says("f(x) = x^TA^TAx - #b^TAx + b^Tb$. The Hessian matrix is $#A^TA$. For every $d$, $d^TA^TAd = \\|Ad\\|^2 \\ge #$", 2, 2, 0)
says("exactly if $Ad = #$. If the columns of $A$ are independent, this happens only for $d = #$", 0, 0)
says(r"there is some $d \ne #$ along", 0)

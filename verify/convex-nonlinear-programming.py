from math import sqrt

import numpy as np
from book import given, same, says

lines = lambda name: open(f"../code/convex-nonlinear-programming/{name}.py.out", encoding="utf-8").read().splitlines()[1:]

given(r"contains $\sqrt{1 + x^2}$", "the story"), given("`norm(1, x)`, the length of the arrow $(1, x)$", "the story")
given(r"$z = \lambda x + (1 - \lambda)y$", "a formula"), given(r"$g(z) \le \lambda g(x) + (1 - \lambda)g(y)$", "a formula"), given(r"\lambda g(x) + (1 - \lambda)g(y)\bigr)", "a formula"), given(r"\lambda h(g(x)) + (1 - \lambda)h(g(y))", "a formula")
given("The inside, $1 + x^2$, is convex", "the example")
given("So $(x^2 + 1)^2$ is accepted, because $x^2 + 1$ is never negative. And $(x^2 - 1)^2$ is refused, rightly: it has two valleys, at $1$ and at $-1$", "computed in the head")
rules = {row[:22].strip(): row[22:].split() for row in lines("rules")}
assert all(row[0] == row[-1] for row in rules.values())
assert rules["sqrt(1 + square(x))"][0] == "unknown" and rules["norm(1, x)"][0] == "convex" and rules["square(1 + exp(x))"][0] == "convex"
given("Why is $y = x^2$ not allowed, although $x^2$ is convex", "a formula"), says("The way from $(#, #)$ to $(#, #)$ goes through $(#, #)$, which", 0, 0, 2, 4, 1, 2), given(r"What is allowed is $y \ge x^2$", "a formula")
given(r"products: $\frac{1}{2}x^\top Qx + c^\top x$", "a formula"), given(r"$\|Ax - b\|^2 = x^\top A^\top Ax - 2b^\top Ax + b^\top b$", "a formula"), given(r"$d^\top A^\top Ad = \|Ad\|^2 \ge 0$", "a formula"), says("shares between # and # that", 0, 1)
given(r"$\sqrt{x^2 + y^2} \le t$ form", "a formula"), given(r"For $y, z \ge 0$", "a formula"), given(r"x^2 \le yz \iff \left\|\binom{2x}{y - z}\right\|", "a formula")
given(r"$4x^2 + (y - z)^2 \le (y + z)^2$ is the same as $4x^2 \le 4yz$. With $z = 1$ this is $x^2 \le y$", "computed in the head")
rng = np.random.default_rng(2)
for x, y, z in rng.uniform(0, 3, (200, 3)):
    same(bool(x * x <= y * z), bool(np.hypot(2 * x, y - z) <= y + z))
    t, M = z, np.array([[z, 0, x], [0, z, y], [x, y, z]])
    same(bool(np.hypot(x, y) <= t), bool(np.linalg.eigvalsh(M)[0] >= 0))
says(r"Two products need $#x_1 + x_2 \le #$ hours. But the # and the # are only estimates. The true pair may lie anywhere within a distance of # from $(#, #)$", 2, 10, 2, 1, 0.5, 2, 1)
says(r"The true pair is $(#, #) + #\,u$, where $u$ has a length of at most #. The extra hours are $#\,u^\top x$", 2, 1, 0.5, 1, 0.5), says(r"and then they are $#\,\|x\|$", 0.5)
says(r"#x_1 + x_2 + #\,\|x\| \le #", 2, 0.5, 10)
says(r"The plan $(#, #)$ uses exactly # hours if the estimate is right. In the worst case it needs $# + # \times # = #$", 3, 4, 2 * 3 + 4, 10, 0.5, 5, 12.5)
rung = lines("three_rungs")
value = lambda row: float(row.split("value")[1].split()[0].strip(","))
says("the profit goes from # to #", value(rung[1]), round(value(rung[2]), 2))
given(r"written $X \succeq 0$", "a formula"), given(r"$v^\top Xv \ge 0$ is linear", "a formula"), given("because for $t > 0$", "a formula"), given(r"\\ x^\top & t \end{bmatrix} \succeq 0", "a formula")
says("Minimize $#a + b$ such that the matrix with $a$ and $b$ on the diagonal and # beside", 4, 2)
says(r"$a \ge #$, $b \ge #$ and $ab \ge #$", 0, 0, 4)
given(r"On $b = \frac{4}{a}$, the goal is $4a + \frac{4}{a}$. The slope $4 - \frac{4}{a^2}$ is zero at $a = 1$", "computed next")
says("So $a = #$, $b = #$, and the value is #", 1, 4, 8)
says("The eigenvalues have the sum # and the product #, so they are # and #", 5, 0, 0, 5)
same([round(float(v), 9) + 0.0 for v in np.linalg.eigvalsh([[1, 2], [2, 4]])], [0, 5])
m = lines("matrices")
assert m[0].endswith("a 1.000, b 4.000, value 8.000")
says("a certain mix would have a risk of $#$", round(float(m[2].split()[-1]), 2)), says("the smallest eigenvalue is now #", float(m[-1].split("[")[1].split()[0]))
says("An enclosure of width $w$ and height $h$ costs $#w + #h$. Its area must be at least #. The limit $wh \\ge #$ is", 2, 8, 4, 4)
given(r"Then $wh \ge 4$ becomes $u + v \ge \ln 4$. That is straight. The cost is $2e^u + 8e^v$", "computed in the head")
given(r"With $w = \frac{4}{h}$, the cost is $\frac{8}{h} + 8h$, which is least at $h = 1$", "computed next")
says("So $w = #$ and the cost is #. Both parts cost the same, #", 4, 16, 8)
assert rung[-1] == "fence: value 16.0000, 4.000 by 1.000" and "accepted? False  with logarithms? True" in rung[-2]
given(r"such as $3x^2y^{-1} + 5\sqrt{x}$", "an example")
for row in (r"$\frac{a}{b} \le c$, where $b > 0$", r"maximize $xy$ with $x, y > 0$", r"$xy \ge 4$ with $x, y > 0$ | $\sqrt{xy} \ge 2$", r"| $\frac{x^2}{y}$ with $y > 0$ |", r"$\sqrt{x^2 + y^2 + 1}$ | the length of $(x, y, 1)$", r"$\sqrt{x} \le 2$ | $x \le 4$"):
    given(row, "computed in the head")
says("at most # from the metro exit, and nobody should walk more than #", 3, 7), says(r"\|x - m\| \le # \\", 3), says(r"\|x - h_i\| \le # \quad", 7)

fit = [row.split() for row in lines("one_wrong_row")]
says("One of # rows is wrong", 15), says("The truth is $# + #$ per km", 10, 2.5)
says("toward the wrong row: # per km", float(fit[0][3])), says("The line is at #, and the typical error is #", float(fit[1][3]), float(fit[1][8]))

given("needs the power $p = q^2$. The water plan needs $q = 3$ this hour", "the story"), given(r"An engineer writes $p \ge q^2$", "the story")
says("At a price of # USD, the solver makes $p$ as small as possible: $p = #$, a cost of #", 5, 3**2, 5 * 9)
says("the price is $#$. Now power is paid for. The solver takes the largest $p$ that the machine allows, #, with the same flow of #. The plan says: earn # USD. But a pump that moves # takes #, not #", -2, 20, 3, 40, 3, 9, 20)
given("that $p$ and $q^2$ are nearly equal", "a formula")
given(r"$\|x\| \le 5$ and $\|x\|^2 \le 25$ are", "an example"), given("`quad_form(x, Q) == 1`", "an example")
given("Why is $x^2 = y$ not allowed", "a formula"), given(r"relax it to $x^2 \le y$", "a formula")

given(r"The goal is $\frac{1}{2}x^\top Qx$ with linear limits. Is it convex for $Q = \begin{bmatrix} 2 & 1 \\ 1 & 2 \end{bmatrix}$? And for $\begin{bmatrix} 1 & 2 \\ 2 & 1 \end{bmatrix}$", "the exercise")
says("has the eigenvalues $# + # = #$ and $# - # = #$. Both", 2, 1, 3, 2, 1, 1), says("*The second* has $# + # = #$ and $# - # = #$. Along $(#, #)$", 1, 2, 3, 1, 2, -1, 1, -1)
same([round(float(v)) for q in ([[2, 1], [1, 2]], [[1, 2], [2, 1]]) for v in np.linalg.eigvalsh(q)], [1, 3, -1, 3])
says("CVXPY refuses `sqrt(x) <= #` and accepts `square(x) <= #`", 2, 4)
given(r"$\sqrt{x} \le 2$ means $0 \le x \le 4$", "computed in the head"), says("*Write* `x >= #` and `x <= #`", 0, 4), says(r"`square(x) <= #` allows $# \le x \le #$", 4, -2, 2)
given(r"(a) $\frac{x}{x + y} \ge 0.3$", "the exercise"), given(r"(c) $\frac{x^2}{y} \le z$. (d) $xy \le 4$", "the exercise")
says(r"$#x - #y \ge #$. Straight", 0.7, 0.3, 0), given(r"As a cone it is $x^2 \le yz$", "a formula")
says("The points $(#, #)$ and $(#, #)$ are allowed. The point halfway, $(#, #)$, has the product #", 1, 4, 4, 1, 2.5, 2.5, 6.25), given(r"$\ln x + \ln y \le \ln 4$ is straight", "computed in the head")
says(r"Maximize $#x_1 + #x_2$ with $\|x\| \le #$", 3, 4, 5)
says("the product of the arrows $(#, #)$ and $x$", 3, 4), says("The arrow $(#, #)$ has the length #, so $x = (#, #)$, and the value is $# + # = #$", 3, 4, 5, 3, 4, 9, 16, 25)
says(r"$\frac{x}{\|x\|} = (#, #)$. The balance $(#, #) = \mu\,(#, #)$ gives $\mu = #$. So one more unit of radius brings #, and indeed the best value for the radius $r$ is $#r$", 0.6, 0.8, 3, 4, 0.6, 0.8, 5, 5, 5)
given(r"$f(x, t) = \frac{x^2}{t}$ is convex for $t > 0$", "the exercise"), given(r"In $x$ twice: $\frac{2}{t}$. Mixed: $-\frac{2x}{t^2}$. In $t$ twice: $\frac{2x^2}{t^3}$", "derivatives")
given(r"\frac{2a^2}{t} - \frac{4xab}{t^2} + \frac{2x^2b^2}{t^3} = \frac{2}{t^3}(ta - xb)^2 \ge 0", "computed next")
for x, t, a, b in rng.uniform(0.5, 3, (20, 4)):
    same(round(2 * a * a / t - 4 * x * a * b / t**2 + 2 * x * x * b * b / t**3, 9), round(2 / t**3 * (t * a - x * b) ** 2, 9))

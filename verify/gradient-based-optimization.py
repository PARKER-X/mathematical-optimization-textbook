from math import log, sqrt

import numpy as np
from book import given, same, says

lines = lambda name: open(f"../code/gradient-based-optimization/{name}.py.out", encoding="utf-8").read().splitlines()[1:]
num = lambda text: float(text.replace(",", ""))

d = lines("deliveries")
raw_steps, raw_ratio = num(d[0].split()[-1]), num(d[0].split()[-3])
scaled = d[2].split()
says("It has # past deliveries", 200)
says("After # thousand steps the program says that the fixed time is # minutes. The right answer is #. Nothing", raw_steps / 1000, num(d[1].split()[1].strip(",")), num(d[5].split()[1].strip(",")))
says("Now the right answer is there after # steps", num(scaled[-1]))
assert d[3] == d[5]
says("has values up to #, and squares up to # million", 2000, 2000**2 / 1e6)
says("*A ratio of # million.*", round(raw_ratio / 1e6))
says("the program stopped after # thousand", 200)
says("*After scaling, the ratio is #.*", num(scaled[-3]))

given("$f(x) = x^4 - 6x^2 + 4x$ and start at 2. There the slope is $4x^3 - 12x + 4 = 12$ and the bend is $12x^2 - 12 = 36$", "computed next")
same([4 * 8 - 24 + 4, 48 - 12], [12, 36])
says(r"With $\eta = #$ the next point is $# - # \times # = #$", 0.05, 2, 0.05, 12, 1.4)
says(r"With $\eta = #$ it is $# - # = #$. That is beyond the lowest point of this valley, which is near #", 0.2, 2, 2.4, -0.4, round(max(np.roots([4, 0, -12, 4]).real), 2))
assert sorted(np.roots([4, 0, -12, 4]).real)[1] > -0.4
given(r"is $2 - \frac{12}{36} \approx 1.67$. In effect it chose $\eta = \frac{1}{36} \approx 0.028$", "computed next")
same([round(2 - 12 / 36, 2), round(1 / 36, 3)], [1.67, 0.028])

for words in (r"+ \tfrac{L}{2}\|d\|^2", r"With $\eta = \frac{1}{L}$, each step of gradient descent lowers the value by at least $\frac{1}{2L}\|\nabla f(x)\|^2$", r"Put $d = -\frac{1}{L}\nabla f(x)$ into the parabola. The second term becomes $-\frac{1}{L}\|\nabla f(x)\|^2$ and the third $+\frac{1}{2L}\|\nabla f(x)\|^2$. Together that is $-\frac{1}{2L}\|\nabla f(x)\|^2$",
              "Say that all bends lie between $m > 0$ and $L$", r"Let $f$ have all its bends between $m > 0$ and $L$. With $\eta = \frac{1}{L}$, each step multiplies the distance to the best value by at most $1 - \frac{m}{L}$", r"+ \frac{m}{2}\|y - x\|^2$", r"at $y = x - \frac{1}{m}\nabla f(x)$, and it is $f(x) - \frac{1}{2m}\|\nabla f(x)\|^2$", r"\ge 2m\,(f(x) - f^*)", r"at least $\frac{2m}{2L}(f(x) - f^*)$",
              r"With $\eta = \frac{1}{L}$, after $k$ steps", r"\frac{L\,\|x_0 - x^*\|^2}{2k}", r"\le f(x_i) - \frac{1}{2L}\|g\|^2$", r"- \tfrac{1}{2L}\|g\|^2 \\", r"= \tfrac{L}{2}\|x_i - x^*\|^2 \\", r"- \tfrac{L}{2}\|x_{i+1} - x^*\|^2.", r"x_i - x^* - \frac{1}{L}g$", r"at most $\frac{L}{2}\|x_0 - x^*\|^2$"):
    given(words, "a formula")
given(r"at most about $14\,\kappa$ steps, because $\ln 10^6 \approx 13.8$", "computed next")
same(round(log(10**6), 1), 13.8)
says(r"With $\kappa = #$ that is # steps. With $\kappa = #$ it is # thousand", 10, 140, 1000, 14)
says("Usually $c = #$, which", 0.0001)


def race(k, h):
    f = lambda p: 0.5 * p[0] ** 2 + 0.5 * k * p[1] ** 2
    H, start = np.array([1.0, k]), np.array([4.0, h])

    def steps(rule):
        p = last = start
        for n in range(1000):
            if f(p) <= 1e-6 * f(start):
                return n
            p, last = rule(p, last), p

    def halve(p, _):
        t, g = 1.0, H * p
        while f(p - t * g) > f(p) - 1e-4 * t * (g @ g):
            t /= 2
        return p - t * g
    r = sqrt(k)
    return [steps(lambda p, _: p - H * p / k), steps(lambda p, _: p - ((H * p) @ (H * p)) / ((H * p) @ (H * H * p)) * H * p), steps(halve),
            steps(lambda p, l: p - 4 / (1 + r) ** 2 * H * p + ((r - 1) / (r + 1)) ** 2 * (p - l)), steps(lambda p, _: p - p)]


fixed, exact, halving, heavy, newton = race(10, 1)
says(r"At $\kappa = #$, the start at $(#, #)$ takes the fixed step # steps to a millionth of the height. The best step each time takes #, halving takes #, and momentum #", 10, 4, 1, fixed, exact, halving, heavy)
same(newton, 1)

for words in (r"e_{k+1} = (1 + \beta - \eta\lambda)\,e_k", r"$z^2 - (1 + \beta - \eta\lambda)z + \beta = 0$", r"If $(1 + \beta - \eta\lambda)^2 < 4\beta$", r"between $(1 - \sqrt{\beta})^2$ and $(1 + \sqrt{\beta})^2$", r"Set $\eta m = (1 - \sqrt{\beta})^2$ and $\eta L = (1 + \sqrt{\beta})^2$", r"$\sqrt{\kappa} = \frac{1 + \sqrt{\beta}}{1 - \sqrt{\beta}}$", r"\frac{\sqrt{\kappa} - 1}{\sqrt{\kappa} + 1}", r"about $1 - \frac{2}{\sqrt{\kappa}}$"):
    given(words, "a formula")
given(r"At $\kappa = 10{,}000$ that means", "the square of a hundred")
given("the matrix has $10^{12}$ entries", "the square of a million")

given(r"$f(x, y) = x^2 - y^2 + \frac{1}{4}y^4$", "the example")
given(r"at $y = \pm\sqrt{2}$ and $x = 0$, with the value $-1$. At $(0, 0)$", "computed next")
same(round(-2 + 4 / 4, 9), -1)
says("Start at $(#, #)$. The slope", 1, 0.5)
given(r"The slope is $(2x,\ -2y + y^3) = (2, -0.875)$. The bends are 2 along $x$ and $-2 + 3y^2 = -1.25$", "computed next")
same([-2 * 0.5 + 0.5**3, -2 + 3 * 0.25], [-0.875, -1.25])
given(r"$-\frac{-0.875}{-1.25} = -0.7$", "computed next")
says("to $(#, #)$, toward the saddle", 0, round(0.5 - 0.875 / 1.25, 2))
y = 0.5
for _ in range(6):
    y -= (-2 * y + y**3) / (-2 + 3 * y * y)
assert abs(y) < 1e-9
given(r"$T^\top y = y - \rho\,y(s^\top y) = y - y = 0$", "a formula"), given(r"\rho = \frac{1}{s^\top y}", "a formula"), given(r"If $s^\top y > 0$, yes. For any $v \ne 0$", "a formula"), given(r"$s^\top y > 0$ means", "a formula")

b = [r.split() for r in lines("bent_valley")]
says("*The slope alone* takes # steps and # values", int(b[0][1]), int(b[0][3]))
says("*Newton* takes # steps", int(b[1][1])), says("*BFGS* takes # steps with slopes only. Our # lines", int(b[2][1]), 6)
assert int(b[3][4]) < int(b[2][3])

s = [r.split() for r in lines("small_samples")[1:]]
far = [float(r[-1]) for r in s]
says("One exact step reads # rows and leaves a distance of #. With # rows per step, a tenth of this reading already brings #", 100000, round(far[0], 2), 100, round(far[2], 2))
says("does not help: #, then #. The", round(far[3], 2), round(far[4], 2)), says("Ten exact steps are at #", round(far[1], 3)), says("shrinking steps, the distance is #", round(far[5], 2))
given(r"$\frac{1}{k}$ is of this kind", "a formula")
given(r"a step of $\frac{1}{L}$ times the slope", "a formula")

given(r"For $f(x) = \frac{1}{2}Lx^2$, for which $\eta$ does gradient descent reach 0? What happens at $\eta = \frac{1}{L}$, and what at $\eta = \frac{2}{L}$", "the exercise")
given(r"$x_{k+1} = (1 - \eta L)\,x_k$", "a formula"), given(r"if $|1 - \eta L| < 1$, that is for $0 < \eta < \frac{2}{L}$", "a formula")
given(r"*Below* $\frac{1}{L}$", "the limit"), given(r"*At* $\frac{1}{L}$ the factor is 0", "the limit"), given(r"*Between* $\frac{1}{L}$ and $\frac{2}{L}$", "the limit"), given(r"*At* $\frac{2}{L}$ the factor is $-1$", "the limit")
given("Start at $x_0 = 7$ with $f(x) = (x - 3)^2$", "the exercise")
says(r"The slope at # is $# \times # = #$. We need $# - #\eta = #$, so $\eta = #$. The bend is # everywhere", 7, 2, 4, 8, 7, 8, 3, 0.5, 2)
given(r"$0.5 = \frac{1}{2}$", "computed in the head")
given("$f(x_1, x_2) = 2x_1^2 + 8x_2^2$ from $(4, 2)$", "the exercise"), given("The slope is $(4x_1, 16x_2) = (16, 32)$", "computed in the head")
says(r"The bends are # and #, so $\kappa = #$", 4, 16, 4), given(r"the safe step is $\frac{1}{16}$", "one over the largest bend")
given(r"$(4, 2) - \frac{1}{16}(16, 32) = (3, 0)$", "computed in the head")
says("The value fell from # to #", 2 * 16 + 8 * 4, 2 * 9)
says("$(#, #) - (#, #) = (#, #)$. The value is #", 4, 2, 4, 2, 0, 0, 0)
says(r"At $x = #$ we have $f(#) = #$ and the slope $#$. The direction is $d = #$. Trying $\eta = #$ gives $f(#) = #$. Is this accepted with $c = #$? And with $c = #$", 2, 2, 10, -4, 1, 1, 3, 9.8, 0.1, 0.0001)
says(r"*With* $c = #$ the value must be at most $# + # \times # \times (#) = #$. But $#$ is larger, so the step is refused. The next try is $\eta = #$, where $f(#)$ must be at most $# - # = #$", 0.1, 10, 0.1, 1, -4, 9.6, 9.8, 0.5, 2.5, 10, 0.2, 9.8)
says("*With* $c = #$ the limit is $#$", 0.0001, 9.9996), says("promised a fall of # and the step brought only #", 4, round(10 - 9.8, 9))
given(r"$H^{-1}q_i = \frac{1}{\lambda_i}q_i$", "a formula"), says("eigenvectors $q_i$ of length #", 1)
given(r"$-\frac{2^2}{2} - \frac{0.875^2}{-1.25} = -2 + 0.6125 \approx -1.39$", "computed next")
same([0.875**2 / 1.25, round(-2 + 0.6125, 2)], [0.6125, -1.39])

# Four tries for one step
_f = lambda x: 4 * x * x
says("Take $f(x) = #x^#$ at $x = #$. The value is # and the slope is #. So the direction is $d = -#$, and the condition asks for a value of at most $# - # \\cdot #\\,\\eta$", 4, 2, 1, _f(1), 8, 8, 4, 0.0001, 64)
_tries = ((1, -7, 196), (0.5, -3, 36), (0.25, -1, 4), (0.125, 0, 0))
same([(1 - 8 * s, _f(1 - 8 * s)) for s, _, _ in _tries], [(x, v) for _, x, v in _tries]), same([_f(x) <= 4 - 0.0001 * 64 * s for s, x, _ in _tries], [False, False, False, True])
says("| # | −# | # | no | | # | −# | # | no | | # | −# | # | no | | # | # | # | yes |", *(abs(v) for row in _tries for v in row))
says("jump from # to −# and back", 1, 1), says(r"The largest bend here is #, and $\frac{#}{#}$ is the step", 8, 1, 8)

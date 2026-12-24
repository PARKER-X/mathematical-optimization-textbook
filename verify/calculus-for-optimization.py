import math
import sys

import numpy as np
from scipy.optimize import minimize, minimize_scalar

from book import given, same, says

sys.path.append("../code/calculus-for-optimization")
from autodiff import gradient, steel


def S(x, V=32): return x**2 + 4 * V / x
def slope(f, x, h=1e-5): return (f(x + h) - f(x - h)) / (2 * h)
def bend(f, x, h=1e-3): return (f(x + h) - 2 * f(x) + f(x - h)) / h**2


# --- The tank
says("holds # cubic meters", 32)
says(r"The height must be $#/x^2$ to get the volume. The bottom has $x^2$ square meters. Each of the four walls has $x \times #/x^2 = #/x$", 32, 32, 32)
given(r"S(x) = x^2 + \frac{128}{x}", "four times 32")
same(4 * 32, 128)
says("| side $x$, meters | # | # | # | # | # |", 2, 3, 4, 5, 8)
says("| steel $S(x)$, square meters | # | # | # | # | # |", *map(S, (2, 3, 4, 5, 8)))
says("Around # it is good. But is # the best, or #, or #", 4, 4, 3.9, 4.05)
says("From # to # meters, the steel changes by $# - # = #$ square meters", 3, 4, S(4), round(S(3), 1), round(S(4) - S(3), 1))
says("We want the slope *at* #. So take a second point, $# + h$", 3, 3)
says("$(x + h)^2 - x^2 = #xh + h^2$. Divide by the step $h$, and you have $#x + h$. When $h$ goes to zero, $#x$ remains", 2, 2, 2)
given(r"For $1/x$, the change is", "the function")
given(r"\frac{1}{x + h} - \frac{1}{x} = ", "the function")
given("$-1/x^2$ remains", "derived in the text")
same(round(slope(lambda x: 1 / x, 3), 6), round(-1 / 9, 6))
given(r"S'(x) = 2x - \frac{128}{x^2}", "tried below")
for x in (2, 3, 5):
    assert math.isclose(slope(S, x), 2 * x - 128 / x**2, rel_tol=1e-7)
    assert math.isclose(bend(S, x), 2 + 256 / x**3, rel_tol=1e-5)
says(r"At # it is $# - #/# \approx #$", 3, 6, 128, 9, slope(S, 3))
says("at a rate of # square meters per meter.* For # centimeter more, that is about # square meters less", -slope(S, 3), 1, -slope(S, 3) / 100)
says("still not negative, and so $f'(x) \\ge #$", 0)
says(r"and $f'(x) \le #$", 0)
given("then $f'(x) = 0$.", "the claim")
best = minimize_scalar(S, bounds=(1, 9), method="bounded", options={"xatol": 1e-9}).x
says("$#x = #/x^2$ means $x^3 = #$, and so $x = #$. The height is $#/# = #$ meters, and the steel is # square meters", 2, 128, 64, round(best, 5), 32, 16, 2, round(S(4)))
given(r"$x^n$ | $nx^{n-1}$ |", "a rule")
given(r"$\ln x$ | $1/x$", "a rule")
says(r"One more dollar of price means # posters fewer a week, as in <Ref to=\"FND-01\" />".split(", as")[0], 4)
says(r"One poster fewer means # hours less work. So one more dollar means $# \times # = #$ hours less", 0.2, 4, 0.2, 0.8)

# --- Taylor
given(r"\tfrac{1}{2}f''(z)h^2", "the theorem")
given(r"$M = \frac{1}{2}f''(z)$ for some", "the proof")
says("steps of any size $t$ from # to $h$", 0)
says("It is zero at $t = #$", 0)
says("So $g'(s) = #$ for some $s$ between # and $h$. Also $g'(#) = f'(x) - f'(x) = #$. Now apply the same argument to $g'$, which is zero at # and at $s$", 0, 0, 0, 0, 0)
given(r"$g''(t) = f''(x + t) - 2M$. So $M = \frac{1}{2}f''(x + t^*)$", "the proof")
says("would like to use $x = #$ meters and not #", 4.2, 4)
says("$S''(x) = # + #/x^3$, and at # it is #", 2, 256, 4, bend(S, 4).round(3) if hasattr(bend(S, 4), "round") else round(bend(S, 4), 3))
given(r"\tfrac{1}{2} \times 6 \times 0.2^2 = 0.12", "worked out in the next line")
same(round(6 * 0.2**2 / 2, 9), 0.12)
says(r"$#^2 + #/# - # \approx #$. A side that is # percent too long costs a quarter of a percent", 4.2, 128, 4.2, 48, S(4.2) - 48, 100 * 0.2 / 4)
assert 0.2 < 100 * (S(4.2) - 48) / 48 < 0.3
given('title="What does it cost to be 5 percent off?"', "tested above")

# --- Two directions
says("The height is $#/(xy)$. Two walls have $#/y$ each and the other two $#/x$", 32, 32, 32)
given(r"S(x, y) = xy + \frac{64}{x} + \frac{64}{y}", "twice 32")
says("For the tank it is $y - #/x^2$. In the same way, the one by $y$ is $x - #/y^2$", 64, 64)
value, (gx, gy) = gradient(steel, 2.0, 4.0)
says("At $x = #$ and $y = #$, the gradient is $(# - #, \\; # - #) = (#, #)$", 2, 4, 4, 16, 2, 4, gx, gy)
says("along a direction $d$ of length #", 1)
says("Among all directions of length #", 1)
says("of length #, and $t$ lies between $#$ and #, because $d$ has length #. So the slope is $t\\|\\nabla f\\|$. It is largest for $t = #$, smallest for $t = #$, and zero for $t = #$", 1, -1, 1, 1, 1, -1, 0)
two = minimize(lambda p: steel(*p), [2, 7], method="Nelder-Mead", options={"xatol": 1e-9, "fatol": 1e-12}).x
says("For the tank, $y = #/x^2$ and $x = #/y^2$. Put the first into the second, and you get $x = x^4/#$, so $x^3 = #$. Again $x = #$ and then $y = #$", 64, 64, 64, 64, *two.round(5))
same(64 / (64 / 3**2) ** 2, 3**4 / 64)
says("For the tank at $(#, #)$ it is", 4, 4)
says(r"\begin{bmatrix} #/x^3 & # \\ # & #/y^3 \end{bmatrix} = \begin{bmatrix} # & # \\ # & # \end{bmatrix}", 128, 1, 1, 128, 128 / 64, 1, 1, 128 / 64)
says("Its eigenvalues are # and #", *np.linalg.eigvalsh([[2, 1], [1, 2]]).round(9))
given(r"& + \tfrac{1}{2}d^T\nabla^2f(x)d", "Taylor's formula")
says(r"Let $\nabla f(x) = #$, and let", 0)
says("a direction $d$ of length #. Since", 1)
given(r"= \frac{1}{2}t^2 \cdot d^T", "Taylor's formula")
says(r"for each small $t \ne #$", 0)
says("derivative zero at #. The first", 0)


def f(x, y): return x * x + 3 * y * y - 6 * x + 12 * y + 25


says("Minimize $f(x, y) = x^2 + #y^2 - #x + #y + #$", 3, 6, 12, 25)
at = minimize(lambda p: f(*p), [0, 0]).x.round(4)
says("$#x - # = #$ gives $x = #$, and $#y + # = #$ gives $y = #$", 2, 6, 0, at[0], 6, 12, 0, at[1])
says("The Hessian matrix has # and # on the diagonal and zeros", 2, 6)
says("$# + # - # - # + # = #$", 9, 12, 18, 24, 25, f(3, -2))
says("$f(x, y) = (x - #)^2 + #(y + #)^2 + #$", 3, 3, 2, 4)
for x, y in ((0, 0), (1, 5), (-2, 3)):
    same(f(x, y), (x - 3) ** 2 + 3 * (y + 2) ** 2 + 4)
says("The gradient is $(#x, #y)$, and at $(#, #)$ it is zero. The Hessian matrix has # and $#$ on the diagonal", 2, -2, 0, 0, 2, -2)
says("would report $(#, #)$ as the answer", 0, 0)

# --- Limits and data
says("a side of only # meters. At #, the derivative is $#$, not zero. We would like to go on but may not. So # is the best, with # square meters", 3, 3, slope(S, 3), 3, S(3))
says("The function $|x|$ has its lowest point at #, and there it has a corner. The slope is $#$ on the left and # on the right", 0, -1, 1)
says("wants # cubic meters. Must we solve again? For a volume $V$, the steel is $S(x, V) = x^2 + #V/x$", 33, 4)
given(r"2x - \frac{4V}{x^2} = 0", "tried below")
def side(V): return (2 * V) ** (1 / 3)
def cheapest(V): return S(side(V), V)


same(round(side(32), 9), 4)
same(round(minimize_scalar(lambda x: S(x, 33), bounds=(1, 9), method="bounded").x, 4), round(side(33), 4))
says("Let $g(x, p) = #$ hold", 0)
says("Say $g_x > #$ at our point", 0)
says("For $g_x < #$, look at", 0)
says("Here $g_V = #/x^2 = #$, and $g_x$ is the second derivative #. So the best side grows by $#/# \\approx #$ meters", -4, -4 / 16, 6, 0.25, 6, slope(side, 32))
says("the derivative of $x^2 + #V/x$ by $V$ is $#/x = #$. One more cubic meter costs # square meter of steel. The exact answer for # cubic meters is #, and our rule says #", 4, 4, 4 / 4, round(slope(cheapest, 32), 6), 33, cheapest(33), 48 + 1)

# --- The computer
says("stores about # digits", 16)
given(r"\frac{f(x + h) - f(x - h)}{2h}", "both sides")
errors = {k: [abs((S(3 + h) - S(3)) / h - slope(S, 3)), abs((S(3 + h) - S(3 - h)) / (2 * h) - (6 - 128 / 9))] for k in range(1, 14, 2) for h in [10.0**-k]}
same(min(errors, key=lambda k: errors[k][1]), 5)
given("Around $10^{-5}$ is a good choice", "tried above")
says("With # variables, that is # evaluations", 1000, 1000)
lines = len(open("../code/calculus-for-optimization/autodiff.py").read().splitlines())
says("in about # lines", round(lines, -1))
says("For the point (#, #) it prints the steel, #, and the gradient that we found by hand, $(#, #)$", 2, 4, value, gx, gy)

# --- Practice
says("A point like (#, #) or (#, #) hides", 0, 0, 1, 1)
given("If one variable is about 0.001 and another about 1,000,000", "an example of sizes")
given("a unit that makes it about 1.", "advice")
says("costs # square meter\" is right near #. For # cubic meters the rule says #, and the truth is about #", 1, 32, 64, 48 + 32, cheapest(64))
given('would bring about 12 USD. One more day of delivery time would save about 40 USD', "example sentences")
says("For directions of length #, it is the smallest", 1)

# --- Exercises
def c(x): return x**3 - 3 * x


says("the derivative of $f(x) = x^3 - #x$ is zero", 3)
says("$f'(x) = #x^2 - #$ is zero for $x = #$ and $x = #$. The second derivative is $#x$. At # it is #, so the curve bends upward there, and # is lower than its neighbors: $f(#) = #$. At $#$ it is $#$, so this is a highest point among its neighbors, with $f(#) = #$",
     3, 3, 1, -1, 6, 1, 6, 1, 1, c(1), -1, -6, -1, c(-1))
same([round(slope(c, 1), 6) + 0, round(slope(c, -1), 6) + 0, round(bend(c, 1), 4)], [0, 0, 6])
says("For $x = #$ it is $# + # = #$", -3, -27, 9, c(-3))


def q(p): return 3 * p[0] ** 2 + 2 * p[0] * p[1] + p[1] ** 2 - 6 * p[0]


low = minimize(q, [0, 0]).x.round(4)
says("Take $f(x_1, x_2) = #x_1^2 + #x_1x_2 + x_2^2 - #x_1$", 3, 2, 6)
says(r"The gradient is $(#x_1 + #x_2 - #, \; #x_1 + #x_2)$. The Hessian matrix is $\begin{bmatrix} # & # \\ # & # \end{bmatrix}$", 6, 2, 6, 2, 2, 6, 2, 2, 2)
says("Then $#x_1 = #$, so $x_1 = #$ and $x_2 = #$. The value is $# - # + # - # = #$", 4, 6, *low, 6.75, 4.5, 2.25, 9, round(q(low), 6))
says("the determinant is $# - # = #$", 12, 4, 8)
says(r"positive for all $d \ne #$", 0)
g = np.array([3, 4])
says("the gradient is $(#, #)$. What is the slope in the direction $(#, #)$? In the direction $(#, #)$? In which direction does nothing change? A step of length # is allowed", 3, 4, 0.6, 0.8, 1, 0, 0.1)
says(r"In the direction $(#, #)$ it is $# + # = #$. That is the length of the gradient, $\sqrt{# + #} = #$, so it is the steepest way up. In the direction $(#, #)$ the slope is #", 0.6, 0.8, 1.8, 3.2, round(g @ [0.6, 0.8], 9), 9, 16, np.linalg.norm(g), 1, 0, g @ [1, 0])
says(r"along $(#, #)$ or its opposite: $# \times # - # \times # = #$", 0.8, -0.6, 3, 0.8, 4, 0.6, 0)
says("in the direction $(#, #)$, with the slope $#$. A step of # lowers it by about #", -0.6, -0.8, -5, 0.1, 0.5)
says("in this direction times $#^2$", 0.1)


def parabola(x): return 1 + x + x * x / 2


says("fits $e^x$ at $x = #$. How good is it at # and at #? Give a bound for the error at # with the formula, and explain why the parabola is useless at #", 0, 0.1, 1, 0.1, 5)
says("and at # they are #. So the parabola is $# + x + x^2/#$", 0, 1, 1, 2)
says("At # it gives #, and the true value is about #. At # it gives # instead of #", 0.1, parabola(0.1), math.exp(0.1), 1, parabola(1), math.e)
given(r"the error is $\frac{1}{6}f'''(z)h^3$", "Taylor's formula with one more term")
given(r"this is at most $\frac{1}{6} \times 1.11 \times 0.001 \approx 0.000185$", "worked out in the next lines")
same(round(1.11 * 0.001 / 6, 6), 0.000185)
assert math.exp(0.1) < 1.11
says("For $h = #$ this", 0.1)
says("The true error is about #", math.exp(0.1) - parabola(0.1))
says("At # the parabola gives #, and the true value is about #", 5, parabola(5), math.exp(5))


def C(x, V=32): return 2 * x * x + 4 * V / x
def cube(V): return V ** (1 / 3)


x = cube(32)
same(round(minimize_scalar(C, bounds=(1, 9), method="bounded", options={"xatol": 1e-9}).x, 5), round(x, 5))
says("the cost is $C(x) = #x^2 + #V/x$. Find the best $x$ for $V = #$", 2, 4, 32)
says(r"$C'(x) = #x - #V/x^2 = #$ gives $x^3 = V$. For $V = #$ this is $x \approx #$ meters", 4, 4, 0, 32, x)
says(r"The height is $#/#^2 \approx #$ meters", 32, 3.175, 32 / x**2)
says(r"The cost is $# \times # + #/# \approx #$", 2, x * x, 128, 3.175, C(x))
given(r"From $x = V^{1/3}$, the derivative is $\frac{1}{3}V^{-2/3} \approx 0.033$", "worked out in the next line")
same(round(slope(cube, 32), 3), 0.033)
says(r"$g = #x - #V/x^2$ has $g_V = #/x^2 \approx #$ and $g_x = # + #V/x^3 = #$. The quotient is again #", 4, 4, -4, -4 / x**2, 4, 8, round(4 + 8 * 32 / x**3, 9), 4 / x**2 / 12)
says(r"by $V$: $#/x \approx #$. One more cubic meter costs about # units", 4, 4 / x, slope(lambda V: C(cube(V), V), 32))

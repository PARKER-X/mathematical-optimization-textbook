import math

import numpy as np
from scipy.optimize import minimize, minimize_scalar

from book import given, same, says

lines = lambda name: [line for line in open(f"../code/implementing-nonlinear-programming/{name}.py.out", encoding="utf-8").read().splitlines() if not line.startswith("#")]

tank = lambda x: x - 3 * math.log(x)
best = round(minimize_scalar(tank, bounds=(0.1, 20), method="bounded").x, 3)
edge = lines("off_the_edge")
says("is $x - # \\ln x$, and the best size is #. The program starts at #, a reasonable guess, and prints #.", 3, best, 10, float(edge[0].split("[")[1].split("]")[0]))
assert "nan" in edge[0] and "x [3.]" in edge[1] and "x [3.]" in edge[2]

gain, swing = np.array([8, 12, 15]), np.array([[0.020, 0.005, 0.002], [0.005, 0.040, 0.010], [0.002, 0.010, 0.070]])


def shares(target):
    result = minimize(lambda w: w @ swing @ w, np.ones(3) / 3, bounds=[(0, 1)] * 3, options={"ftol": 1e-14}, constraints=[{"type": "eq", "fun": lambda w: w.sum() - 1}, {"type": "ineq", "fun": lambda w: gain @ w - target}])
    return result.x, round(100 * math.sqrt(result.fun), 1)


given("They bring 8, 12 and 15%", "the example"), given("at least 11%? Or 13%", "the example")
low = [round(v, 3) for v in shares(9)[0]]
says(r"Target #%.* The shares bring $# \cdot # + # \cdot # + # \cdot # = #\%$", 9, low[0], 8, low[1], 12, low[2], 15, round(float(gain @ low), 3))
says("*# and #%.* More gain costs more risk: #%, then #%", 11, 13, shares(11)[1], shares(13)[1]), says("*#%.* Only the third", 15), says("the risk jumps to #%", round(100 * math.sqrt(0.07), 1)), given("*25%.* Nobody", "above every gain")

wave = lambda x: 0.12 * x * x + 1.1 * math.cos(1.6 * x) + 0.15 * x + 1.5
error = {}
for k in range(1, 15):
    h = 10.0 ** -k
    error[k] = abs((math.exp(1 + h) - math.exp(1)) / h / math.e - 1), abs((math.exp(1 + h) - math.exp(1 - h)) / 2 / h / math.e - 1)
assert min(error, key=lambda k: error[k][0]) in (7, 8) and min(error, key=lambda k: error[k][1]) in (5, 6) and error[5][1] < 1e-9
given("keeps about 16 digits", "computer numbers"), given(r"by about $10^{-16}$ of its size", "computer numbers"), given(r"error is about $10^{-16}/h$", "the same"), given(r"That is near $h = 10^{-8}$. Then the error is about $10^{-8}$", "tested above"), given("best step is near $10^{-5}$. You get about 10 good digits", "tested above"), given("shrinks with $h^2$", "a formula")
given(r"\tfrac{1}{2} h^2 f''(x)$. So the guess is wrong by about $\tfrac{1}{2} h", "a formula"), says("For # variables, each slope needs # more values", 500, 500)

given("slope of $3x^2 + 2xy + 5y^2 - 4x$ by hand and writes $-2x + 10y$ instead of $2x + 10y$", "the example")
point = np.linalg.solve([[6, 2], [2, 10]], [4, 0])
same(list(point), [5 / 7, -1 / 7]), same(3 * point[0] ** 2 + 2 * point[0] * point[1] + 5 * point[1] ** 2 - 4 * point[0], -10 / 7)
stop = lines("wrong_slope")
assert "[0.551 0.06 ]" in stop[2] and "success False" in stop[2]
says(r"stops at $(#,\ #)$", 0.551, 0.06), given(r"$(5/7,\ -1/7)$, with the value $-10/7 = -1.4286$", "checked above"), same(round(-10 / 7, 4), -1.4286)
says("For the right one it prints #, and for the wrong one #. At the start $x = #$, so $#x$ and $-#x$ differ by exactly #", 0, float(stop[3].split()[-1]), 2, 2, 2, 8)

valleys = sorted({round(minimize(lambda x: wave(x[0]), [s], bounds=[(-3.5, 3.5)]).x[0], 2) for s in (-2, 2)})
says("at # and #: $#x^2 + #\\cos(#x) + #x + #$", *valleys, 0.12, 1.1, 1.6, 0.15, 1.5), given("Say $x \\ge 0.000001$", "code")

says("has # USD for three", 60000), given(r"$s\,(1 - e^{-x/v})$", "a formula")
size, speed = np.array([900, 600, 400]), np.array([40, 20, 10])
low_, high = 0, 100
for _ in range(200):  # the price at which the budget is used up
    price = (low_ + high) / 2
    money = np.maximum(0, speed * np.log(size / speed / price))
    low_, high = (price, high) if money.sum() > 60 else (low_, price)
visitors = float(np.sum(size * (1 - np.exp(-money / speed))))
says("$# + # + # = #$. The budget", *[round(float(m), 2) for m in money], 60), says("the next # USD would bring # visitors", 1000, round(price, 2)), says("Equal parts, # for each", 20)
given(r"900(1 - e^{-1/2}) + 600(1 - e^{-1}) \\ & \quad + 400(1 - e^{-2})", "the example"), says(r"400(1 - e^{-2}) = #. \end{aligned} $$ The answer brings #, which", round(float(np.sum(size * (1 - np.exp(-20 / speed)))), 1), round(visitors, 1))
given("It starts at −0.5", "the program"), given("all numbers near 1.", "advice"), given("`bounds=[(0, 10)]`", "code"), given("a step of $10^{-8}$ measures", "an example")

# Exercises
says("A function has # variables and needs # seconds", 500, 0.01), says("That is # values, or # seconds. The exact slope takes # seconds. It is # times", 501, 5.01, 0.03, 167), given("such as 0.000001", "an example"), given("from 0 to 5", "the exercise"), given("`(10, 2)`", "code")
given(r"f(x) = x^2 \cdot (x + 3)$ at $x = 2$", "the exercise"), given("$x$ is $(2, 1)$", "a definition"), given(r"$x \cdot x$ is $(4,\ 1 \cdot 2 + 2 \cdot 1) = (4, 4)$", "checked next"), given("$x + 3$ is $(5, 1)$", "checked next"), given(r"$(4 \cdot 5,\ 4 \cdot 5 + 4 \cdot 1) = (20, 24)$", "checked next"), given("$f(x) = x^3 + 3x^2$, so $f'(x) = 3x^2 + 6x$, and at 2 this is $12 + 12 = 24$", "checked next")
same([1 * 2 + 2 * 1, 4 * 5, 4 * 5 + 4 * 1, 3 * 4 + 6 * 2], [4, 20, 24, 24])
newton = lambda x: x - (1 - 3 / x) / (3 / x**2)
given(r"Minimize $x - 3 \ln x$ with", "the exercise"), given("Start at 10. What", "the exercise"), given("$f'(x) = 1 - 3/x$ and $f''(x) = 3/x^2$", "a formula"), given(r"x - \frac{x^2}{3} + x = 2x - \frac{x^2}{3} = x\left(2 - \frac{x}{3}\right)", "checked next"), same(newton(10), 10 * (2 - 10 / 3))
says(r"From #, this is $# \cdot (# - #/#) = #$", 10, 10, 2, 10, 3, round(newton(10), 1)), given("positive if $x < 6$", "the root of 2 − x/3"), given(r"put $x = 3(1 + e)$ and get $x_{\text{new}} = 3(1 - e^2)$", "checked next"), given("$e$ between −1 and 1, the new error is $e^2$, then $e^4$", "a formula")
x, errors = 5, []
for _ in range(5):
    errors.append(abs(x / 3 - 1)), (x := newton(x))
says("From $x = #$, $e$ is #, then #, #, # and #", 5, *[round(e, 3) for e in errors[:4]], round(errors[4], 4))

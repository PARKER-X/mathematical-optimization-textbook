from fractions import Fraction as F
from math import sqrt

import numpy as np
from book import given, same, says

lines = lambda name: open(f"../code/nonlinear-optimization-algorithms-and-solvers/{name}.py.out", encoding="utf-8").read().splitlines()[1:]
ways, asked, units = lines("four_ways"), lines("ask_scipy"), lines("units")

given("Minimize $(x - 3)^2 + 2(y - 2)^2$ inside a circle of radius 2. The wish $(3, 2)$ is", "the problem")
goal, limit = lambda v: (v[0] - 3) ** 2 + 2 * (v[1] - 2) ** 2, lambda v: v @ v - 4
angle = np.linspace(0, np.pi / 2, 2000001)
best = 2 * np.array([np.cos(angle), np.sin(angle)])[:, np.argmin((2 * np.cos(angle) - 3) ** 2 + 2 * (2 * np.sin(angle) - 2) ** 2)]
says("All of them arrive at $(#, #)$", round(best[0], 3), round(best[1], 3))
assert asked[0].split("]")[0] == "SLSQP        [1.4939 1.3297" and "value 3.1668" in asked[1]

given("must be exact, $h(x) = 0$", "a formula"), given(r"\frac{\rho}{2}h(x)^2. $$ This", "a formula")
at = lambda rho: 3 * rho / (2 + rho)
says("Minimize $x^2$ such that $x = #$. The answer is #, of course", 3, 3)
given(r"The slope of $x^2 + \frac{\rho}{2}(x - 3)^2$ is $2x + \rho(x - 3)$", "a derivative"), given(r"x = \frac{3\rho}{2 + \rho}", "a formula")
for x in (0.3, 1.7):  # the slope against a difference
    f = lambda x: x * x + 5 * (x - 3) ** 2
    same(round((f(x + 1e-5) - f(x - 1e-5)) / 2e-5, 5), round(2 * x + 10 * (x - 3), 5))
says(r"$\rho = #$ gives #, half of what we need. *Stiff:* $\rho = #$ gives #. *Very stiff:* $\rho = #$ gives #", 2, at(2), 100, round(at(100), 2), 10000, round(at(10000), 4))
says("It is never #. That is", 3), says("the goal pulls with a slope of #", 6)
t = np.array([-best[1], best[0]]) / 2
bend = np.diag([2, 4]) + 2 * 1.0081 * np.eye(2)
says(r"with $\rho = #$, the ground bends about # across the wall and about # along it", 1000, 1000 * (2**2) * 4, round(float(t @ bend @ t)))
given(r"\frac{\rho}{2}h(x)^2. $$ </Step>", "a formula"), given(r"\bigl(\lambda + \rho\,h(x)\bigr)\nabla h = 0", "a formula"), given(r"$\nabla f + \lambda^*\nabla h = 0$", "a formula"), given(r"$\rho\,h(x) = 0$. So the plan is on", "a formula")
says(r"Again $x^2$ with $x = #$, and the soft spring $\rho = #$. The slope is $#x + \lambda + #(x - #)$", 3, 2, 2, 2, 3), given(r"$x = \frac{6 - \lambda}{4}$", "computed next")
price, table = F(0), []
for _ in range(4):
    x = (6 - price) / 4
    assert 2 * x + price + 2 * (x - 3) == 0
    table.append((x, price + 2 * (x - 3)))
    price = table[-1][1]
given("| 1 | 0 | 1.5 | $0 + 2 \\times (1.5 - 3) = -3$ |", "computed next")
same(table[0], (F(3, 2), -3))
given("| 2 | $-3$ | 2.25 | $-4.5$ |", "computed next"), same(table[1], (F(9, 4), F(-9, 2)))
given("| 3 | $-4.5$ | 2.625 | $-5.25$ |", "computed next"), same(table[2], (F(21, 8), F(-21, 4)))
given("| 4 | $-5.25$ | 2.8125 | $-5.625$ |", "computed next"), same(table[3], (F(45, 16), F(-45, 8)))
says("The price goes to $#$, the true one, because the slope of $x^2$ at # is #", -6, 3, 6)
given(r"like* $g(x) \le 0$", "a formula"), given(r"$\max(0, \mu + \rho\,g(x))$", "a formula"), given(r"For a limit $g(x) \le 0$, the room", "a formula")

given(r"Minimize $x^2 + 2x$ such that $x \ge 0$. The best point is $x = 0$. The slope there is 2, so the wall must push with 2", "computed in the head")
given(r"the slope of $x^2 + 2x - \mu\ln x$ is $2x + 2 - \frac{\mu}{x}$. It is zero where $2x^2 + 2x = \mu$", "a derivative"), given(r"\frac{-1 + \sqrt{1 + 2\mu}}{2}", "checked next")
for mu in (10, 1, 0.1, 0.01):
    x = (-1 + sqrt(1 + 2 * mu)) / 2
    same(round(2 * x * x + 2 * x, 9), mu)
    given(f"| {mu} | {x:.4f} | {mu / x:.4f} | {mu} |", "computed here")
says("The plan goes to # and the push goes to #", 0, 2)
given(r"p\,\nabla g(x) &= 0", "a formula"), given(r"\nabla g(x)^\top d \le 0", "a formula"), given(r"\frac{1}{2}d^\top B d$. But", "a formula")

B, x, wish = np.diag([2.0, 4.0]), np.array([1.5, 1.0]), np.array([3.0, 2.0])
slope, out, g = B @ (x - wish), 2 * x, limit(x)
says("the method stands at $(#, #)$, inside, with the price #. This is round # in", 1.5, 1, 0, 1)
says(r"The goal has $(# \times (#), # \times (#)) = (#, #)$, and the bowl bends # in $x$ and # in $y$", 2, -1.5, 4, -1, *slope, 2, 4)
says("The limit $x^2 + y^2 - #$ has the value $#$ and the slope $(#, #)$", 4, g, *out)
free, along = -np.linalg.solve(B, slope), np.linalg.solve(B, out)
says(r"the best step is $(#, #)$, right to the wish. It would raise the straight limit by $# \times # + # \times # = #$. There is room for only #", *free, 3, 1.5, 2, 1, out @ free, -g)
says(r"the step is $(# - #\mu,\ # - #\mu)$. It uses $# - #\mu$ of the limit. This is #", free[0], along[0], free[1], along[1], out @ free, out @ along, -g)
mu = (g + out @ free) / (out @ along)
says(r"for $\mu = # = #$. *So* the step", F(23, 22), round(mu, 3)), same(round(mu, 12), round(23 / 22, 12))
step = free - mu * along
says("the step is $(#, #)$, and the new point is $(#, #)$", *(round(v, 3) for v in step), *(round(v, 3) for v in x + step))
says("so we are outside it by #", round(limit(x + step), 2))
for _ in range(2):
    x, bend = x + step, B + 2 * mu * np.eye(2)
    slope, out, g = B @ (x - wish), 2 * x, limit(x)
    free, along = -np.linalg.solve(bend, slope), np.linalg.solve(bend, out)
    mu = (g + out @ free) / (out @ along)
    step = free - mu * along
says("Two rounds later, the error is below #", 0.001)
assert np.linalg.norm(x + step - best) < 1e-3 and goal(best) < 3.1669
given("are equations $h(x) = 0$", "a formula"), given(r"$\nabla f(x) + \lambda\nabla h(x) = 0$ and $h(x) = 0$", "a formula"), given(r"B\,d &= 0", "a formula"), given(r"\nabla h(x)^\top d &= 0", "a formula"), given(r"$\nabla f(x)^\top d + \frac{1}{2}d^\top Bd$ such that $h(x) + \nabla h(x)^\top d = 0$", "a formula")

row = lambda name, k: next(r for r in ways if r.startswith(name) and int(r.split()[1]) == k)
outside = lambda name, k: float(row(name, k).split("outside by")[1].split()[0])
assert all(outside("penalty", k) > 0 for k in range(1, 6)) and all(8 < outside("penalty", k) / outside("penalty", k + 1) < 11 for k in (3, 4))
assert all(outside("barrier", k) == 0 for k in range(1, 6)) and int(row("barrier", 5).split()[-1]) > int(row("penalty", 5).split()[-1]) > 5
given("have overshot in round 1", "the output")
assert outside("models", 1) == 9 and outside("models", 5) == 0
says("three pairs (broken, cost): $(#, #)$, $(#, #)$ and $(#, #)$", 0.5, 10, 0.1, 14, 0, 20)
says("*A new plan with* $(#, #)$: compared", 0.3, 12), says("*A new plan with* $(#, #)$: the second", 0.2, 15)
beaten = lambda new: any(old[0] <= new[0] and old[1] <= new[1] for old in ((0.5, 10), (0.1, 14), (0, 20)))
assert not beaten((0.3, 12)) and beaten((0.2, 15))
given("falling to nearly 0 | | `inf_du`", "the ideal"), given("from balance | falling to nearly 0 |", "the ideal"), given("| often 1. Tiny", "the ideal")
says("$x$ should be at least # in a circle of radius #", 2.5, 2)
assert "[3.0001 2.0003] value 0.0" in asked[5] and "success False" in asked[6]
usd, billions = units[0], units[4]
says("It costs # USD instead of #, five times as much", int(billions.split(", ")[-1].split()[0]), int(usd.split(", ")[-1].split()[0])), same(round(15630 / 3167), 5)
says("such as #. In billions", 0.000001)
assert (15630 - 3167) / 1e9 < 0.00002
given("usual changes are around 1", "advice"), given("If one decision is 0.000002 m³ and another is 400,000 W", "an example"), given("lie between about 0.01 and 100", "advice")
given(r"limits like $0 \le x \le 1$", "an example"), given(r"$x \cdot y = 0$*", "an example")
says("With # decisions, a full matrix has ten billion entries. That is # GB", 100000, 100000**2 * 8 / 1e9)
given("The limits on tank 3", "an example"), given("needed 20 rounds for months suddenly needs 200", "an example"), given(r"price times room is $\mu$ instead of 0", "a formula"), given("and goes to 0. - Seq", "a formula")

# Exercises
says(r"Minimize $x^2$ such that $x = #$. Use a spring with $\rho = #$", 2, 10)
says(r"The slope $#x + #(x - #)$ is zero at $x = # = # = #$. The plan is short by $#$", 2, 10, 2, F(20, 12), F(5, 3), round(5 / 3, 3), F(1, 3))
says(r"*Price.* $# + # \times \left(#\right) = #$. The true one is $#$, because the slope of $x^2$ at # is #", 0, 10, F(-1, 3), round(-10 / 3, 3), -4, 2, 4)
x = F(35, 18)
same(2 * x - F(10, 3) + 10 * (x - 2), 0)
given(r"$2x - \frac{10}{3} + 10(x - 2) = 0$", "checked here"), says(r"gives $x = # = #$. Now it is short by $#$, six times less", x, round(35 / 18, 3), 2 - x)
given(r"the factor $\frac{2}{2 + \rho}$", "a formula"), says(r"For $\rho = #$ that is $#$", 10, F(1, 6))
given(r"Minimize $2x$ such that $x \ge 1$, with the barrier $-\mu\ln(x - 1)$", "the exercise"), given(r"The slope is $2 - \frac{\mu}{x - 1}$, which is zero at $x = 1 + \frac{\mu}{2}$", "computed in the head")
says(r"For $\mu = #$ this is #, for $\mu = #$ it is #", 1, 1.5, 0.01, 1.005), given(r"$\frac{\mu}{x - 1} = 2$ for", "computed in the head"), given("When $x$ comes close to 1", "the exercise")
given(r"Minimize $(x - 3)^2 + (y - 2)^2$ such that $x + y \le 3$ and $x \le 2.5$", "the exercise")
says("With $x = #$, the best $y$ is #. The sum is #, more than #", 2.5, 2, 4.5, 3)
says(r"The only point is $(#, #)$. The goal pulls there with $(# \times #, # \times #) = (#, #)$", 2.5, 0.5, 2, 0.5, 2, 1.5, 1, 3), given(r"$\mu_1(1, 1) + \mu_2(1, 0)$", "the walls")
push = np.linalg.solve([[1, 1], [1, 0]], [1, 3])
says(r"So $\mu_1 = #$ and $\mu_2 = #$", *(round(float(v), 9) for v in push))
says(r"The nearest point to $(#, #)$ on the line $x + y = #$ is $(#, #)$. The pull is $(#, #)$, so $\mu_1 = #$. And $x = #$ is below #. No wall is in the way and none pulls. Done, with the value #", 3, 2, 3, 2, 1, 2, 2, 2, 2, 2.5, 2)
given("`inf_pr` is $10^{-9}$, `inf_du` moves between 100 and 5,000 for 300 rounds", "the exercise"), given("`inf_pr` falls to 12 and stays", "the exercise"), given("stops after round 1 with", "the exercise"), given("one limit is broken by 12 and", "the exercise"), given("Multiply the goal by 1,000", "advice")
says("A model of a chemical plant has # decisions", 100000), given(r"about $\frac{1}{3}n^3$ operations", "the usual count")
given(r"$10^5 \times 10^5 = 10^{10}$ numbers with 8 bytes each: 80 GB", "computed here")
given(r"$\frac{1}{3} \times 10^{15}$ operations", "computed here"), given("does $10^{11}$ per second", "an assumption"), says("needs about # seconds", round(1e15 / 3 / 1e11, -2)), given("$10^6$ numbers are 8 MB", "computed in the head")
same(1e5 * 1e5 * 8 / 1e9, 80)

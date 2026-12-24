from itertools import product
from math import ceil, comb, floor, sqrt

import highspy
import numpy as np

from book import given, same, says

OUT = "../code/branch-and-bound/{}.py.out"
lines = lambda name: open(OUT.format(name), encoding="utf-8").read().splitlines()[1:]  # the first line is the run

# --- the beginning
rows = [list(map(float, line.replace("%", "").split())) for line in lines("good_enough")[1:]]
says("A company has # possible projects and five", 60)
given("there are $2^{60}$ selections", "computed next")
assert 1e18 < 2**60 < 1.2e18
says("would be busy for # years", int(2**60 / 1e9 / 3600 / 24 / 365.25))
says("within # percent of the best, then within # percent", rows[0][0], rows[1][0])
says("already had a plan worth #. In the end, # was the best value. So what did it do in the # boxes", rows[1][1], rows[3][1], rows[3][3] - 1)
same([rows[1][3], rows[3][1]], [1, 770])
says("You already know one for #. Now", 800)
says("For one district it says #", 900)
says('"nothing below #"', 100)

# --- splitting
says("gave the plan $(#, #)$. The number of large vans is whole. So it is at most #, or it is at least #. Between # and # there", 2.7, 1.8, 2, 3, 2, 3)
given(r"$\lceil v \rceil = \lfloor v \rfloor + 1$ for the next", "a formula")
says(r"$x_j - \lfloor v \rfloor$ is whole and more than #, so it is at least #. That is $x_j \ge \lfloor v \rfloor + #$", 0, 1, 1)
says("it was for reason # or #, and", 2, 3)
says("whole numbers with $#x - #y = #$", 2, 2, 1)
says("always finds something: $(#, #)$, then $(#, #)$, then $(#, #)$", 0.5, 0, 1, 0.5, 1.5, 1)
assert all(2 * x - 2 * y == 1 for x, y in [(0.5, 0), (1, 0.5), (1.5, 1)])


# --- a tiny exact solver for two variables
def corner(goal, A, b, low, high):
    A = [*A, (-1, 0), (0, -1), (1, 0), (0, 1)]
    b = [*b, -low[0], -low[1], high[0], high[1]]
    found = []
    for i in range(len(A)):
        for j in range(i):
            M = np.array([A[i], A[j]], float)
            if abs(np.linalg.det(M)) > 1e-9:
                x = np.linalg.solve(M, [b[i], b[j]])
                if all(np.dot(r, x) <= s + 1e-9 for r, s in zip(A, b)):
                    found.append((round(float(np.dot(goal, x)), 6), *(round(float(v), 6) + 0.0 for v in x)))
    return max(found, default=None)


vans = lambda low=(0, 0), high=(9, 9): corner((5, 4), [(1, 1), (2, 1)], (4.5, 7.2), low, high)
says(r"Maximize $#x_1 + #x_2$ with whole numbers, $x_1 + x_2 \le #$ and $#x_1 + x_2 \le #$", 5, 4, 4.5, 2, 7.2)
z, a, b = vans()
says("The relaxation gives $(#, #)$ with #. All values are whole, so no plan is worth more than #. Split", a, b, z, floor(z))
z, a, b = vans(high=(2, 9))
says(r"*Left, $x_1 \le #$.* Now $(#, #)$ with #", 2, a, b, z)
z, a, b = vans(high=(2, 2))
says(r"- $x_2 \le #$: the plan $(#, #)$ with #. It is whole", 2, a, b, z)
z, a, b = vans(low=(0, 3), high=(2, 9))
says(r"- $x_2 \ge #$: $(#, #)$ with #. Still above #", 3, a, b, z, 18)
z, a, b = vans(low=(3, 0))
says(r"*Right, $x_1 \ge #$.* Now $(#, #)$ with #", 3, a, b, z)
says(r"- $x_2 \ge #$: then $#x_1 + x_2 \ge #$, more than #", 2, 2, 2 * 3 + 2, 7.2)
assert vans(low=(3, 2)) is None
z, a, b = vans(low=(3, 0), high=(9, 1))
says(r"- $x_2 \le #$: $(#, #)$ with #. Split on $x_1$. For $x_1 \ge #$ nothing", 1, a, b, z, 4)
assert vans(low=(4, 0), high=(9, 1)) is None
z, a, b = vans(low=(3, 0), high=(3, 1))
says(r"For $x_1 \le #$ we get $(#, #)$ with #. It is whole and better than #", 3, a, b, z, 18)
says("with the bound #. Every plan in it has a whole value, so at most #. We have # already", 19.5, 19, 19)
says("so $(#, #)$ is the best plan. We opened # boxes after the root, and we did not look at most of the # plans", 3, 1, 8, len([p for p in product(range(5), repeat=2) if sum(p) <= 4.5 and 2 * p[0] + p[1] <= 7.2]))
says("a bound of # is as good as #", 19.5, 19)
given('problem="max 5x1 + 4x2; x1 + x2 <= 4.5; 2x1 + x2 <= 7.2', "the same problem")
says("It needed # boxes, while we needed # by hand", len(lines("vans")) - 1, 9)

# --- order and rule

table = [line.split() for line in lines("search_order")[1:]]
says("Here is a test with # projects and", 14)
deep = [list(map(int, r[-4:])) for r in table if r[0] == "deepest"]
wide = [list(map(int, r[-4:])) for r in table if r[0] == "best"]
assert max(r[1] for r in deep) == 15 and min(r[1] for r in deep) == 14
says("the first plan came after about # boxes. With the best bound first, it came after # or more", 15, min(r[1] for r in wide))
assert all(d[3] > w[3] for d, w in zip(deep, wide))
assert deep[2][3] < deep[1][3] and wide[2][3] < wide[1][3]
given("After some splits on $x_7$, you", "a name")

says("the number moves between # and # by default", 1, 5)
# --- gap
says("best plan # thousand USD, bound # thousand USD", 420, 399)
says("is $(# - #)/# = #$ percent", 420, 399, 420, 100 * 21 / 420)
says("The best plan costs between # and #. By waiting, the company can save *at most* # thousand", 399, 420, 21)
says("the plan is # percent too expensive", 5)
standard = highspy.Highs().getOptionValue("mip_rel_gap")[1]
says("For HiGHS it is # percent", 100 * standard)
says("For the tours that is # USD, and nobody cares. For a plan worth a billion it is # USD", round(420_000 * standard, 6), 1e9 * standard)

# --- explosion
says(r"$$ #z_1 + #z_2 + \dots + #z_n = n. $$", 2, 2, 2)
given("more than $2^{n/2}$ boxes, whichever", "from the proof")
says("$a$ variables are fixed at # and $b$ at #. The others can add up to anything between # and $n - a - b$", 0, 1, 0)
given(r"The sum should be $n/2$, so there is a plan as long as $b \le n/2 \le n - a$", "a formula")
given("only after more than $n/2$ variables are fixed. In the first $(n+1)/2$ levels", "a formula")
given("the level $(n+1)/2$ has $2^{(n+1)/2}$ boxes", "a formula")
sizes = {int(r.split()[0]): int(r.split()[1]) for r in lines("worst_case")[1:]}
assert all(3.4 < sizes[n + 2] / sizes[n] < 4 for n in (3, 5, 7, 9))
assert all(v > 2 ** (n / 2) for n, v in sizes.items())
says("With $n = #$, even", 99)
given("is $2^{50}$, about a million billion", "computed next")
same((99 + 1) // 2, 50)
assert 1e15 < 2**50 < 1.2e15
says("divide the equation by #, and see that", 2)
given("a sum of whole numbers equals $n/2$", "a formula")
says("each plan exists in # copies", 120)

# --- too early
says("The bound in a box says #, and the incumbent has #. All values are whole, so nothing in the box can be worth more than #", 770.9, 770, 770)
says("adds a project worth #. The program still runs. It has an incumbent of #, and it closes a box with the bound #. But in this box there is a plan worth #", 12.5, 770, 770.9, 770.5)
says("multiples of #, a box may be closed when its bound is less than # above the incumbent. For # and #, the difference is #", 0.5, 0.5, 770.9, 770, 0.9)
says("returns #. Treat", 2.9999999)
says("so far: # USD a week. Waiting can save at most # USD", 420_000, 21_000)
given("For $2z_1 + \\dots + 2z_n = n$ with an odd $n$, every tree has more than $2^{n/2}$", "from the text")
says("Your solver stands at # percent for", 3), says("whether # percent is good enough", 3)

# --- exercises
says("the best plan costs # and the bound is #. What is the gap in percent of the plan? The solver is told to stop at # percent. Does it stop? And at # percent", 250, 245, 2, 0.5)
says("The gap is $(# - #)/# = #$, so # percent. The best value lies between # and #", 250, 245, 250, 0.02, 2, 245, 250)
says(r"With a limit of # percent the solver stops. With # percent it goes on, until the difference is at most $# \times # = #$", 2, 0.5, 0.005, 250, 1.25)
says(r"a plan of # with a bound of # would do: $#/# \approx #$ percent", 249, 248, 1, 249, round(100 / 249, 1))
says("$x_3 = #$. Which two", 4.65)
says("The best plan known costs #. The relaxation in a box gives #", 420, 435)
says(r"$x_3 \le #$ in one box and $x_3 \ge #$ in the other. The value # satisfies", floor(4.65), ceil(4.65), 4.65)
says("*The box with #:* no. Every whole plan in it costs at least #, and we already have one for #", 435, 435, 420)
other = lambda low=(0, 0), high=(9, 9): corner((8, 5), [(1, 1), (9, 5)], (6, 45), low, high)
says(r"Maximize $#x_1 + #x_2$ with whole numbers that are not negative, $x_1 + x_2 \le #$ and $#x_1 + #x_2 \le #$", 8, 5, 6, 9, 5, 45)
z, a, b = other()
says("best plan $(#, #)$ with #. Split", a, b, z)
z, a, b = other(high=(3, 9))
says(r"*Left, $x_1 \le #$:* the plan is $(#, #)$ with $# + # = #$", 3, a, b, 24, 15, z)
z, a, b = other(low=(4, 0))
says(r"*Right, $x_1 \ge #$:* then $#x_2 \le # - # = #$, so the plan is $(#, #)$ with $# + # = #$. It could beat #", 4, 5, 45, 36, 9, a, b, 32, 9, z, 39)
says(r"- $x_2 \ge #$: then $#x_1 \le #$, and $x_1 \ge #$ is impossible", 2, 9, 35, 4)
assert other(low=(4, 2)) is None
z, a, b = other(low=(4, 0), high=(9, 1))
given(r"$x_2 \le 1$: then $9x_1 \le 40$, so $x_1 = 40/9 \approx 4.44$, with the value about 40.56", "checked next")
same([round(a, 2), round(40 / 9, 2), round(z, 2), b], [4.44, 4.44, 40.56, 1])
says("It could still beat #", 39)
z, a, b = other(low=(4, 0), high=(4, 1))
says(r"- $x_1 \le #$: $(#, #)$ with #. It cannot", 4, a, b, z)
z, a, b = other(low=(5, 0), high=(9, 1))
says(r"- $x_1 \ge #$: $(#, #)$ with #. It is whole and better than #", 5, a, b, z, 39)
says("The best plan is $(#, #)$ with #. The relaxation has # small units", 5, 0, 40, 2.25)
given("For $2z_1 + \\dots + 2z_n = n$ with an odd $n$, let $m = (n+1)/2$", "a formula")
given(r"has exactly $\binom{n+1}{m}$ closed boxes and $2\binom{n+1}{m} - 1$ boxes in all", "checked next")
for n, v in sizes.items():
    same(v, 2 * comb(n + 1, (n + 1) // 2) - 1)
says("the program's number for $n = #$", 5)
given("If $a = 0$ or $b = 0$, the box itself is closed, so $C = 1$. Otherwise $C(a, b) = C(a - 1, b) + C(a, b - 1)$", "a formula")
given(r"That gives $\binom{2m}{m}$ closed boxes, and $2m = n + 1$", "a formula")
given(r"there are $s + 1$ unsplit boxes. With $\binom{n+1}{m}$ of them, there were $\binom{n+1}{m} - 1$ splits. Together that is $2\binom{n+1}{m} - 1$", "a formula")
says(r"for $n = #$, $m = #$ and $\binom{#}{#} = #$. So there are # boxes", 5, 3, 6, 3, comb(6, 3), sizes[5])

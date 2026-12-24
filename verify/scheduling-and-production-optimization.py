from itertools import permutations
from math import factorial

from book import given, same, says

lines = lambda name: open(f"../code/scheduling-and-production-optimization/{name}.py.out", encoding="utf-8").read().splitlines()[1:]
rules, machines, project, two, shop = map(lines, ("rules", "machines", "project", "two_models", "job_shop"))

jobs = {"A": (4, 1, 6), "B": (2, 2, 14), "C": (6, 3, 9), "D": (3, 1, 7), "E": (5, 5, 17)}
for name, row in jobs.items():
    given(f"| {name} | " + " | ".join(map(str, row)) + " |", "the example")


def ends(order):
    now, out = 0, []
    for name in order:
        now += jobs[name][0]
        out.append(now)
    return out


def goals(order):
    done = dict(zip(order, ends(order)))
    late = [done[n] - jobs[n][2] for n in order]
    return [sum(done.values()), sum(jobs[n][1] * done[n] for n in order), max(late), sum(d > 0 for d in late)]


given(r"$1 \mid r_j \mid \sum T_j$", "a name")
says("There are $#! = #$ orders. With # jobs, there would be more than $#^{18}$", 5, factorial(5), 20, 10)
assert factorial(20) > 10**18
best = [min(goals(order)[k] for order in permutations("ABCDE")) for k in range(4)]
says("this is B, D, A, E, C, with the ends #, #, #, # and #. The sum is #. In the order C, E, A, B, D it was #", *ends("BDAEC"), best[0], goals("CEABD")[0])
given("Smith's rule from 1956", "the source"), says("it gives B, E, C, D, A and #", best[1]), same(goals("BECDA")[1], best[1])
says("It gives A, D, C, B, E, and the worst delay is # hours", best[2]), same(goals("ADCBE")[2], best[2])

done = ends("ADC")
says("A ends at # and is due at #", done[0], 6), says("D ends at # and is due at #", done[1], 7), says("C would end at # and is due at #. Too late. The longest of A, D and C is C with # hours", done[2], 9, 6)
says("B ends at # and is due at #. Fine", ends("ADB")[2], 14), says("E ends at # and is due at #. Fine", ends("ADBE")[3], 17)
same([goals("ADBEC")[3], best[3]], [1, 1]), given("would have had three late jobs: C, B and E", "checked next"), same([n for n, end in zip("ADCBE", ends("ADCBE")) if end > jobs[n][2]] == ["C", "B", "E"], True)
given("published it in 1968", "the source")
assert rules[4].endswith(": 0") and rules[0].split()[-2:] == ["BDAEC", "50"]

# Side by side
given(r"\left(2 - \frac1m\right)", "the theorem"), given(r"+ \left(1 - \frac1m\right)p", "derived in the text")
says("With the lengths #, #, #, #, #, #, # on three machines, the list as it stands ends after # hours. Longest first ends after #. The best is #: $# + #$, $# + #$ and $# + # + #$", 3, 3, 3, 4, 4, 5, 5, 12, 11, 27 / 3, 5, 4, 5, 4, 3, 3, 3)
assert machines[:2] == ["any order: 12", "longest first: 11 best: 9"]
given("task 9 for task 1, and the tasks 5, 6, 7 and 8 for task 4", "the example"), given("| task | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 |", "names"), given("| hours | 3 | 2 | 2 | 2 | 4 | 4 | 4 | 4 | 9 |", "the example")
says("They need # hours, and that is perfect: tasks 1 and 9 alone take #".replace("tasks 1 and 9", "tasks # and #"), 12, 1, 9, 3 + 9), says("Now it takes # hours", 15), says("That takes # hours", 13)
assert machines[2:] == ["three people: 12", "four people: 15", "three people, every task shorter: 13"]
given("task 4 starts at once. So the tasks 5 to 8", "names"), given("and the long task 9 has", "a name"), given("right after task 1.", "a name"), given("saw that task 9 is", "a name"), given("bounds for them, in 1969", "the source")

# In a row
pairs = {1: (5, 2), 2: (1, 6), 3: (9, 7), 4: (3, 8)}
given("| part | 1 | 2 | 3 | 4 |", "names"), says("| cut | # | # | # | # |", *(p[0] for p in pairs.values())), says("| paint | # | # | # | # |", *(p[1] for p in pairs.values()))
given("The smallest number is 1, the cutting of part 2: first. Then 2, the painting of part 1: last. Then 3, the cutting of part 4: second. Part 3 takes", "read from the table")


def chart(order):
    one = two = 0
    for part in order:
        a, b = pairs[part]
        start = max(two, one + a)
        yield part, one, one + a, start, start + b
        one, two = one + a, start + b


for row in chart([2, 4, 3, 1]):
    given("| {} | {} to {} | {} to {} |".format(*row), "computed here")
length = lambda order: list(chart(order))[-1][-1]
every = [length(order) for order in permutations(pairs)]
says("All is done after # hours", min(every)), says("needs $# + # + # + # = #$ hours and cannot start before the first cut is ready, which takes at least #. The worst order needs #", 2, 6, 7, 8, 23, 1, max(every)), same(23 + 1, min(every))

# Project
tasks = {"A design": (3, "", 1, 500), "B website": (5, "A", 2, 100), "C prototype": (4, "A", 2, 300), "D photos": (2, "BC", 0, 0), "E tests": (6, "C", 4, 200), "F launch": (3, "DE", 1, 800)}
for name, (days, before, save, usd) in tasks.items():
    given(f"| {name} | {days} | {', '.join(before) or '–'} | {save} | {usd or '–'} |", "the example")
short = {name[0]: row for name, row in tasks.items()}
start = {}
for name, (days, before, *_) in short.items():
    start[name] = max((start[b] + short[b][0] for b in before), default=0)
end = start["F"] + 3
late = {}
for name in "FEDCBA":
    late[name] = min((late[n] for n in short if name in short[n][1]), default=end) - short[name][0]
says("A at #, B at #, C at #, D at #, E at #, F at #. The project ends on day #", *start.values(), end)
says("so that day # still holds? F at #, E at #, D at #, C at #, B at #, A at #", end, *[late[n] for n in "FEDCBA"])
says("B and D have # days. A, C, E and F have none", late["B"] - start["B"]), same(late["D"] - start["D"], 3), says("$# + # + # + # = #$. </Work", 3, 4, 6, 3, end), says("B and D have # days *together*", 3)
given(r"s \ge 0, \quad 0 \le y_j", "a formula")
costs = [int(line.split()[2]) for line in project[2:]]
steps = [b - a for a, b in zip(costs, costs[1:])]
same(steps, [200, 200, 200, 300, 400, 500])
says("The first three days cost # each", 200), says("a day costs #, then #. The last day costs #", *steps[3:])

# Models
given("Let $z_{jk}$ be 1 in the first case", "a definition"), given("- M(1 - z_{jk}) \\\\ s_j", "a formula"), given(r"sets $z = \frac12$", "an example"), given("Let $x_{jt} = 1$ if", "a definition"), given(r"\sum_t x_{jt} = 1, \qquad", "a formula"), given(r"{\tau = t - p_j + 1}^{t} x_{j\tau} \le 1.", "a formula"), given("there are 60 times", "computed in the head")
three = [(3, 0, 4), (4, 1, 7), (2, 3, 6)]
says("three jobs with the lengths #, # and #. They may start at #, # and #, and they are due at #, # and #", *sum(zip(*three), ()))


def run(order):
    now, out = 0, []
    for j in order:
        now = max(now, three[j][1]) + three[j][0]
        out.append((now, max(0, now - three[j][2])))
    return out


a, b = run([0, 1, 2]), run([0, 2, 1])
says("the order #, #, # ends at #, # and #. Only job # is late, by # hours. The order #, #, # ends at #, # and #. Job # is late by # hours", 1, 2, 3, *[x for x, _ in a], 3, a[2][1], 1, 3, 2, *[x for x, _ in b], 2, b[2][1])
same(min(sum(d for _, d in run(order)) for order in permutations(range(3))), 2)
says("With switches, the bound is #", 0), says("With slots, the bound is #, so", 2)
assert two[:2] == ["switches: 0.0 then 2.0", "a slot for each hour: 2.0 then 2.0"]
given("if A cannot end before 5 and B must start by 4", "an example")
assert shop[0] == "OPTIMAL in 10 hours, none faster than 10"
given("Ten hours, and", "read from the program"), says("The door alone needs # hours, the frame #, the shelf #", 3 + 2 + 2, 4 + 2 + 1, 2 + 4 + 1)
given('it costs 4 hours."', "an example"), given('"Order 17 is late', "an example")

# Exercises
says("have the weights #, # and # and the lengths #, # and #", 10, 12, 9, 2, 4, 3), says("Length over weight: #, # and #. Job # goes", 0.2, round(4 / 12, 3), round(3 / 9, 3), 1)
says(r"*Check:* #, #, # ends at #, # and #: $# \cdot # + # \cdot # + # \cdot # = #$. And #, #, # ends at #, # and #: $# \cdot # + # \cdot # + # \cdot # = #$", 1, 2, 3, 2, 6, 9, 10, 2, 12, 6, 9, 9, 173, 1, 3, 2, 2, 5, 9, 10, 2, 9, 5, 12, 9, 173)
says("Cakes need #, #, #, # and # hours", 4, 5, 6, 3, 2), says("the sum is #, so each oven works at least # hours on average. *Plan:* # and # in the first, #, # and # in the second. Both end at #", 20, 10, 6, 4, 5, 3, 2, 10)
given("6 to the first, 5 to the second, 4 to the second (9), 3 to the first (9), 2 to either one: 11", "computed in the head"), same([5 + 4, 6 + 3, 9 + 2], [9, 9, 11])
says("done by the hour #", 100), given("$s_k \\ge s_j + p_j - M(1 - z_{jk})$? What", "a formula"), given("With $z_{jk} = 0$ the line", "the case"), given(r"so at most 100, and $s_k \ge 0$. So $M = 100$ is", "computed in the head"), given("+ c_{jk} - M(1 - z_{jk})$, and now $M = 100 + c_{jk}$", "computed in the head"), given("so $M = 100 - r_k$, or $100 + c_{jk} - r_k$", "computed in the head")
given("Job 4 takes 6 hours. It may start when job 1 (3 hours) and job 2 (5 hours) are both done, and it is due at 9", "the exercise")
given(r"s_4 \ge s_1 + 3, \quad s_4 \ge s_2 + 5 \\ & T_4 \ge s_4 + 6 - 9, \quad T_4 \ge 0", "the exercise"), given("With $s_1 = s_2 = 0$, job", "the case"), says("job # starts at #, ends at # and is # hours late", 4, 5, 5 + 6, 11 - 9)
says("Each takes # or # days", 8, 12), says("each branch takes # days, so the plan says #", 10, 10)
given(r"is day 8 only if both are quick, with a chance of $\frac14$. Otherwise it is day 12", "computed next"), given(r"$\frac14 \cdot 8 + \frac34 \cdot 12 = 11$", "computed next"), same(8 / 4 + 12 * 3 / 4, 11)
given(r"with a chance of $\frac1{16}$, so $12 - \frac{4}{16} = 11.75$", "computed next"), same(8 / 16 + 12 * 15 / 16, 11.75)

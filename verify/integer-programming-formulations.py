import math
from itertools import combinations, permutations, product

import numpy as np
from scipy.optimize import linprog

from book import given, same, says


def subsets(items):
    return (c for r in range(len(items) + 1) for c in combinations(items, r))


# --- Knapsack
given("We have a budget of 5 million and forty", "an example sentence"), given('The truck has room for 50 units. What', "an example sentence")
given("Let $z_i$ be 1 if we take", "a definition"), given(r"z_i \in \{0, 1\} \end{aligned} $$ There is one single limit", "a definition")
CRATES = [(60, 10), (100, 20), (120, 30)]
says("room for #. They are worth #, # and #, and their sizes are #, # and #", 50, *(v for v, _ in CRATES), *(w for _, w in CRATES))
says("they are worth #, # and #. So take the first and the second. Together they are worth # and need #. The third does not fit into the remaining #", *(v / w for v, w in CRATES), 160, 30, 20)
says("fill the truck exactly and are worth #", max(sum(v for v, _ in c) for c in subsets(CRATES) if sum(w for _, w in c) <= 50))
says(r"where $# \le z_i \le #$, it is best", 0, 1)
says(r"has $z_k > #$", 0)
loose = -linprog([-v for v, _ in CRATES], A_ub=[[w for _, w in CRATES]], b_ub=[50], bounds=(0, 1)).fun
says(r"$# + # + # \times #/# = #$. So no plan can be worth more than #, and we have one with #", 60, 100, 120, 20, 30, loose, 240, 220)
says("for each amount of room from # to $W$", 0)
says("With a room of # that is nothing", 50)

# --- Covering
given(r"Let $z_j$ be 1 if option $j$ is chosen, with", "a definition")
given(r"$\sum_{j \ni i} z_j \ge 1$ | cheapest", "the definition"), given(r"$\sum_{j \ni i} z_j \le 1$ |", "the definition"), given(r"$\sum_{j \ni i} z_j = 1$ |", "the definition")
STATIONS = {1: (10, {1, 2}), 2: (14, {2, 3, 4}), 3: (9, {1, 4})}
says("Station # can reach districts # and #, and it costs #. Station # reaches #, # and # and costs #. Station # reaches # and # and costs #", 1, 1, 2, 10, 2, 2, 3, 4, 14, 3, 1, 4, 9)
given(r"\text{district 1:} \quad & z_1 + z_3 \ge 1 \\ \text{district 2:} \quad & z_1 + z_2 \ge 1 \\ \text{district 3:} \quad & z_2 \ge 1 \\ \text{district 4:} \quad & z_2 + z_3 \ge 1", "tried below")
for z in product((0, 1), repeat=3):
    z1, z2, z3 = z
    limits = [z1 + z3, z1 + z2, z2, z2 + z3]
    for d in (1, 2, 3, 4):
        assert limits[d - 1] == sum(on for on, (_, reach) in zip(z, STATIONS.values()) if d in reach)
cheapest = min((sum(STATIONS[s][0] for s in c), c) for c in subsets(STATIONS) if set().union(*(STATIONS[s][1] for s in c)) == {1, 2, 3, 4})
says("District # can only be reached by station #, so $z_2 = #$. This also takes care of districts # and #. What remains is district #, by station # for # or by station # for #. So build # and #, for #",
     3, 2, 1, 2, 4, 1, 1, 10, 3, 9, *cheapest[1], cheapest[0])
SITES = [(10, "AB"), (14, "BCD"), (10, "ADE"), (13, "ACE"), (8, "BE"), (11, "CDF"), (9, "AF")]
A = [[-(d in reach) for _, reach in SITES] for d in "ABCDEF"]
says("In the figure it promises #, while the best plan costs #", round(linprog([c for c, _ in SITES], A_ub=np.array(A, float), b_ub=[-1] * 6).fun, 6),
     min(sum(c for c, _ in s) for s in subsets(SITES) if set("".join(r for _, r in s)) == set("ABCDEF")))
says("everything is covered for #, but whole plans need #", 3 / 2, 2)

# --- Assignment
given("Let $x_{ij}$ be 1 if person", "a definition")
given(r"\sum_j x_{ij} = 1 \quad \text{(each } i) \\ & \sum_i x_{ij} = 1 \quad \text{(each } j) \\ & x_{ij} \ge 0", "the definition")
given('"Each machine has 40 hours', "an example sentence")

# --- Boxes
given('"How many boards of 6 meters', "an example sentence")
given("Let $y_b$ be 1 if bin $b$ is used, and $x_{ib}$ be 1 if", "a definition")
given(r"\sum_b x_{ib} = 1", "the definition"), given(r"x_{ib}, y_b \in \{0, 1\}", "the definition")
PARCELS = [5, 4, 3, 7, 6, 5]


def first_fit(sizes):
    boxes = []
    for s in sizes:
        box = next((b for b in boxes if sum(b) + s <= 10), None)
        boxes.append([s]) if box is None else box.append(s)
    return boxes


says("The boxes hold # kg, and the parcels weigh #, #, #, #, # and # kg", 10, *PARCELS)
says("Together they weigh # kg, so at least # boxes", sum(PARCELS), sum(PARCELS) / 10)
same(first_fit(PARCELS), [[5, 4], [3, 7], [6], [5]])
says("The boxes become # + #, then # + #, then #, then #. That is # boxes", 5, 4, 3, 7, 6, 5, len(first_fit(PARCELS)))
says("Sort them: #, #, #, #, #, #. Now the boxes become #, then #, then # + #. The # goes to the #, and the # to the #", *sorted(PARCELS, reverse=True), 7, 6, 5, 5, 4, 6, 3, 7)
same(first_fit(sorted(PARCELS, reverse=True)), [[7, 3], [6, 4], [5, 5]])
says("The bound says #, so this", 3)
says("With # boxes there are $#! = #$ copies", 10, 10, math.factorial(10))

# --- Sites
given("Let $y_i$ be 1 if site", "a definition")
given("x_{ij} \\ge 0, \\quad y_i \\in \\{0, 1\\}", "the definition")
F, K, D = [400, 350, 450], [60, 50, 70], [25, 30, 20, 25]
C = np.array([[4, 6, 8, 5], [7, 3, 5, 6], [5, 4, 3, 4]])
says("Opening costs #, # and # USD. The capacities are #, # and # units. The customers need #, #, # and #, together #", *F, *K, *D, sum(D))


def deliver(rent, open_, links=False):
    """With open_ = None the switches are free between 0 and 1."""
    to = [[0] * 3 + [int(k % 4 == j) for k in range(12)] for j in range(4)]
    cap = [[-K[i] * (k == i) for k in range(3)] + [int(k // 4 == i) for k in range(12)] for i in range(3)]
    rows, right = cap, [0] * 3
    if links:
        rows = rows + [[-min(K[i], D[j]) * (k == i) for k in range(3)] + [int(k == 4 * i + j) for k in range(12)] for i in range(3) for j in range(4)]
        right = right + [0] * 12
    box = [(0, 1)] * 3 if open_ is None else [(o, o) for o in open_]
    found = linprog([*(rent * np.array(F)), *C.ravel()], A_ub=rows, b_ub=right, A_eq=to, b_eq=D, bounds=box + [(0, None)] * 12)
    return round(found.fun, 2) if found.success else None


rows = [(1, 1, 0), (0, 1, 1), (1, 0, 1), (1, 1, 1)]
assert all(deliver(0, o) is None for o in product((0, 1), repeat=3) if o not in rows)
says("No single warehouse has room for #", 100)
says("| first, second | # | # | # | | second, third | # | # | # | | first, third | # | # | # | | all three | # | # | # |",
     *(n for o in rows for n in (int(np.dot(F, o)), deliver(0, o), deliver(1, o))))
says("only # USD apart", deliver(1, rows[1]) - deliver(1, rows[0]))
says("the relaxation without them is worth #, and with them #", deliver(1, None), deliver(1, None, True))

# --- Lots
given("and $y_t$ be 1 if there is a setup", "a definition")
given(r"s_{t-1} + x_t = d_t + s_t", "the definition"), given(r"x_t, s_t \ge 0, \quad y_t \in \{0, 1\}", "the definition")
given(r"$d_t + d_{t+1} + \dots$", "an index")
given("every week and $h > 0$", "a condition"), given("$x_t > 0$ and $s_{t-1} > 0$", "a condition")
WEEKS = [20, 60, 10, 50, 70, 15]


def lots(starts):
    return 80 * len(starts) + sum(d * (t - max(s for s in starts if s <= t)) for t, d in enumerate(WEEKS))


says("The demand is #, #, #, #, # and #. A setup costs # USD, and keeping a unit for a week costs # USD", *WEEKS, 80, 1)
says(r"$# \times # = #$ USD, and no stock", 6, 80, lots(range(6)))
says(r"# USD, and the storage costs $# + # \times # + # \times # + # \times # + # \times # = #$. Together # USD", 80, 60, 2, 10, 3, 50, 4, 70, 5, 15, lots([0]) - 80, lots([0]))
says("setting up in week # for its # units? It would save # for them and # for week #, together #, and costs #. No. In week #, a setup saves", 2, 60, 60, 10, 3, 70, 80, 4)
same(lots([0]) - lots([0, 1]), (60 + 10 + 50 + 70 + 15) - 80)
same(lots([0, 3, 4]) - lots([0, 1, 3, 4]), 70 - 80)
says(r"$# \times # + # \times # + # \times # = #$ compared with week #. Yes. In week # it saves $# + # = #$", 3, 50, 3, 70, 3, 15, lots([0]) - lots([0, 3]) + 80, 1, 5, 70, 15, lots([0, 3]) - lots([0, 3, 4]) + 80)
best = min((lots((0, *s)), (0, *s)) for s in subsets(range(1, 6)))
says("setups in weeks #, # and #. They cost #, and storage costs $# + # + # = #$. Together # USD", *(t + 1 for t in best[1]), 240, 60, 20, 15, 95, best[0])

# --- Colors
given("With $x_{es} = 1$ if exam $e$ is in slot $s$, and $u_s = 1$ if", "a definition")
given(r"\sum_s x_{es} = 1", "the definition"), given("All variables are 0 or 1.", "the definition")
out = open("../code/integer-programming-formulations/exams.py.out", encoding="utf-8").read()
assert "6 exams" in out and "slots needed: 4" in out and "all clash: True" in out
says("Six exams need # slots", 4)
says("that slot # may be used only if slot # is", 2, 1)
says("half in another, # slots satisfy", 2)

# --- Rooms
given("With $x_{ij} = 1$ if department", "a definition")
says("# meters from one to the next. Each day people walk # times between laboratory and ward, # times between laboratory and office, and # times between ward and office", 20, 30, 10, 20)
WALKS = {("L", "W"): 30, ("L", "O"): 10, ("W", "O"): 20}
def meters(row): return sum(n * 20 * abs(row.index(a) - row.index(b)) for (a, b), n in WALKS.items())


short = min(permutations("LWO"), key=meters)
same(short.index("W"), 1)
says("Neighbors are # meters apart, and the two outer rooms #. So every pair walks # meters, and the pair at the ends walks # more", 20, 40, 20, 20)
says(r"$# \times # = #$ meters. The second is smallest if the pair with the fewest walks is at the ends: laboratory and office, with $# \times # = #$ meters", 60, 20, 1200, 10, 20, 200)
says("for # meters a day", meters(short))
says(r"With # rooms there are # plans, with # rooms #, and with # rooms about $# \times #^{32}$", 3, 6, 10, math.factorial(10), 30, math.factorial(30) / 1e32, 10)
given("with 30 departments and rooms there are hundreds", "worked out in the next line")
assert 2e5 < math.comb(900, 2) < 9e5

# --- Exercises
given("Let $z_j$ be 1 if tour $j$ is flown", "a definition"), given(r"$\sum_{j \ni i} z_j = 1$ for each flight", "the definition")
given(r"Then $\ge 1$ is enough", "the definition")
given("For the workers: $x_{11} + x_{12} + x_{13} = 1$, $x_{21} + x_{22} + x_{23} = 1$, $x_{31} + x_{32} + x_{33} = 1$", "the definition")
given("For the tasks: $x_{11} + x_{21} + x_{31} = 1$, $x_{12} + x_{22} + x_{32} = 1$, $x_{13} + x_{23} + x_{33} = 1$. And all $x_{ij} \\ge 0$", "the definition")
says(r"The first worker has # choices, the second #, and the third #. So there are $# \times # \times # = #$ plans", 3, 2, 1, 3, 2, 1, len(list(permutations(range(3)))))
says('"the sum of all nine variables is #"', 3)
says("a setup cost of # USD and a unit cost of # USD. Exactly # units are needed", 500, 10, 100)
says("and what with $M = #$?", 10000)
says(r"Minimize $#y + #x$ with $x = #$, $x \le My$ and $y \in \{#, #\}$. The smallest $M$ is #", 500, 10, 100, 0, 1, 100)
says("pays $# + # = #$ USD", 500, 1000, 1500)
says(r"*With $M = #$,* the relaxation needs $y \ge #$ and costs # USD", 100, 1, 1500)
says("*With $M = #$,* it needs only $y = #$ and costs $# + # = #$ USD. It has lost # of the # USD", 10000, 0.01, 5, 1000, 1005, 495, 500)
says("to the end adds up to # units. Show that $M_t = #$ is valid", 340, 340)
says("equals # plus the stock at the end", 340), says("So $x_t$ is at most #", 340), says("afterward, all # units", 340)
says("has # USD. Of each kind", 1500)
given(r"\sum_{i \in G_k} z_i \le 1", "the definition"), given(r"& z_i \in \{0, 1\} \end{aligned} $$ If each kind *must*", "the definition")
given("write $= 1$", "the definition")
says("a cheap model for # USD with rating # and a good one for # USD with rating #. Per # USD the cheap ones have # points and the good ones #. The rule buys three cheap ones, for # points and # USD, and # USD are left. The good ones cost exactly # USD and have # points",
     100, 3, 500, 9, 100, 3, 9 / 5, 9, 300, 1200, 1500, 27)
says("from cheap to good costs # USD and brings # points", 400, 6)

from itertools import permutations

import numpy as np
from book import given, same, says
from scipy.optimize import linprog

lines = lambda name: open(f"../code/network-optimization/{name}.py.out", encoding="utf-8").read().splitlines()[1:]
one, lib, bad = lines("one_method"), lines("libraries"), lines("broken")

given('"half of technician 1"', "the story"), given("needs something, and 0 if it only", "a definition"), given("& 0 \\le x \\le u", "a formula")
given("| shortest route | 1 at the start, 1 at the end | length | none |", "the model"), given("| as much as goes | 0 | given |", "the model"), given("each person gives 1, each job needs 1", "the model")

# Most flow
says(r"$S \to A \to B \to T$, you send #, then # more, and you are stuck at #", 6, 2, 8)
says(r"Send # along $S \to B$. At $B$, the # units from $A$", 6, 6), says("Now # arrive", 14)
assert one[1] == "most water: 14" == lib[1]
says('"These two pipes can carry # together', 14), given("If capacities are whole numbers, each push adds at least 1", "whole numbers")
given("*each column has exactly one $+1$ and one $-1$*", "the law"), given("the determinant 0, 1 or $-1$. So if all", "the theorem"), given("it is an entry: 0, 1 or $-1$", "the theorem")
given(r"Then the determinant is 0. - ", "computed in the head"), given(r"is $\pm 1$ times the one of a smaller piece, which is 0, 1 or $-1$", "the theorem"), given("Then they are $+1$ and $-1$. Add", "the law"), given("and the determinant is 0. *The corners", "computed in the head"), given(r"And $\det B$ is $1$ or $-1$", "the theorem")
given("tables with one $+1$ for a row and one $+1$ for a column", "a definition"), given("rows of the jobs by $-1$", "a step")
assert bad[0] == "network alone: 1"

# Shortest route
roads = {"SA": 4, "SB": 2, "BA": 1, "BC": 5, "AC": 3, "AT": 8, "CT": 2}
given(r"$S \to A$ 4, $S \to B$ 2, $B \to A$ 1, $B \to C$ 5, $A \to C$ 3, $A \to T$ 8, $C \to T$ 2", "the example")
far, done, table = {"S": 0}, [], []
while len(done) < 5:
    place = min((v for v in far if v not in done), key=far.get)
    done.append(place)
    for road, length in roads.items():
        if road[0] == place and far[place] + length < far.get(road[1], 1e9):
            far[road[1]] = far[place] + length
    table.append((place, far[place], *(("done" if v in done else far.get(v)) for v in "ABCT")))
same([row[1] for row in table], [0, 2, 3, 6, 8])
for row, words in zip(table, ("| $S$ at 0 | 4 | 2 | – | – |", "| $B$ at 2 | 3 | done | 7 | – |", "| $A$ at 3 | done | done | 6 | 11 |", "| $C$ at 6 | done | done | done | 8 |")):
    given(words, "computed here")
    assert [str(v) if v is not None else "–" for v in row[2:]] == [cell.strip() for cell in words.split("|")[2:-1]] and f"${row[0]}$ at {row[1]}" in words
says("with the length #. The direct road", far["T"]), given("published it in 1959 on three pages", "the source")
says(r"Say $S \to A$ is #, $S \to B$ is # and $B \to A$ is $#$. The method finishes $A$ at #, but over $B$ it is only #", 5, 6, -3, 5, 6 - 3)
given("$n - 1$ rounds are enough", "a rule")

# Transport
has, needs, price = np.array([7, 9, 18]), np.array([5, 8, 7, 14]), np.array([[19, 30, 50, 10], [70, 30, 40, 60], [40, 8, 70, 20]])
says("Three factories have #, # and # units. Four stores need #, #, # and #. Both sums are #", *has, *needs, has.sum())
given("| | store 1 | store 2 | store 3 | store 4 | has |", "names")
for i in range(3):
    given(f"| factory {i + 1} | " + " | ".join(str(value) for value in [*price[i], has[i]]) + " |", "the example")
says("| needs | # | # | # | # | # |", *needs, 34)
given("In column 2 it is", "a name"), given("$30 - 8 = 22$, the largest of all, so factory 3 sends 8 to store 2", "computed next")
regret = [np.sort(price[:, j])[1] - np.sort(price[:, j])[0] for j in range(4)] + [np.sort(price[i])[1] - np.sort(price[i])[0] for i in range(3)]
same(max(regret), regret[1]), same(regret[1], 22)
first = np.array([[5, 0, 0, 2], [0, 0, 7, 2], [0, 8, 0, 10]])
same([*first.sum(1), *first.sum(0)], [*has, *needs])
says(r"&# \times # + # \times # + # \times # \\ &\quad + # \times # + # \times # \\ &\quad + # \times # = #", 5, 19, 2, 10, 7, 40, 2, 60, 8, 8, 10, 20, (first * price).sum())


def prices(plan):
    u, v = {0: 0}, {}
    while len(u) + len(v) < 7:
        for i, j in zip(*np.nonzero(plan)):
            if i in u:
                v[j] = price[i, j] - u[i]
            elif j in v:
                u[i] = price[i, j] - v[j]
    return [int(u[i]) for i in range(3)], [int(v[j]) for j in range(4)]


u, v = prices(first)
says("Start with $u_1 = #$. Then $v_1 = #$ and $v_4 = #$. From $v_4$ follow $u_2 = #$ and $u_3 = #$. From these, $v_3 = #$ and $v_2 = #$", 0, v[0], v[3], u[1], u[2], v[2], v[1])
given("Factory 2 and store 2: the prices", "names"), says("the prices say $# - # = #$, but the freight is only #. So this cell saves # per unit", 50, 2, u[1] + v[1], 30, 48 - 30)
given("from factory 2 to store 2. Then store 2 needs one less from factory 3, factory 3 sends it to store 4, and store 4 needs one less from factory 2", "names")
says("The costs change by $# - # + # - # = #$", 30, 8, 20, 60, -18), given("because factory 2 sent only 2 to store 4", "the plan"), says(r"The new cost is $# - # \times # = #$", 779, 2, 18, 743)
second = first + 2 * np.array([[0, 0, 0, 0], [0, 1, 0, -1], [0, -1, 0, 1]])
same((second * price).sum(), 743)
u, v = prices(second)
assert (price - np.add.outer(u, v) >= 0).all()
says("The new prices are $u = (#, #, #)$ and $v = (#, #, #, #)$", *u, *v), says("So # is the best", 743)
says(r"&# \times # + # \times # + # \times # \\ &\quad + # \times # - # \times # \\ &\quad + # \times # + # \times # = #", 7, 0, 9, 32, 18, 10, 5, 19, 8, 2, 7, 8, 14, 10, has @ np.array(u) + needs @ np.array(v))
assert one[2].startswith("factories to stores: 743")

# Assignment
work = np.array([[8, 4, 2, 6], [0, 9, 5, 5], [3, 8, 9, 2], [4, 3, 1, 0]])
matrix = lambda m: r"\begin{bmatrix} " + r" \\ ".join(" & ".join(str(v) for v in row) for row in m) + r" \end{bmatrix}"
given(matrix(work), "the example")
given("technician 2 to call 1 for 0, technician 4 to call 4 for 0, technician 1 to call 3 for 2. What is left is technician 3 with call 2, for 8. Total: 10", "checked next")
same([work[1, 0], work[3, 3], work[0, 2], work[2, 1], 0 + 0 + 2 + 8], [0, 0, 2, 8, 10])
given("But technician 4, who", "a name"), given("that technician 3 could do", "a name")
says("*Rows:* subtract #, #, # and #. *Columns:* column 2 still has no zero, so subtract # there".replace("column 2", "column #"), *work.min(1), 2, (work - work.min(1)[:, None]).min(0)[1])
less = work - work.min(1)[:, None]
less = less - less.min(0)
given(matrix(less), "computed here"), given("technicians 3 and 4 both have their only zero at call 4", "read from the table"), given("by three lines: row 1, column 1 and column 4", "read from the table")
open_ = less[1:, 1:3]
says("The smallest number that no line covers is #", open_.min())
again = less.copy()
again[1:, 1:3] -= 1
again[0, 0] += 1
again[0, 3] += 1
given(matrix(again), "computed here")
given("technician 2 to call 1, technician 3 to call 4, technician 1 to call 3, technician 4 to call 2. The", "checked next")
same([again[1, 0], again[2, 3], again[0, 2], again[3, 1]], [0, 0, 0, 0])
says("The cost is $# + # + # + # = #$", work[1, 0], work[2, 3], work[0, 2], work[3, 1], min(sum(work[i, p[i]] for i in range(4)) for p in permutations(range(4))))
says("We took away $# + # + # = #$ in total", 4, 2, 1, 7), says("costs at least #. </Work", 7)
assert "people to jobs: 7" in one and "people to jobs: 7" in lib
given("With whole costs, this is at least 1", "whole numbers")

given("In a triangle with $AB$ 4, $BC$ 4 and $AC$ 5", "the example"), says("the cheapest net is $AB$ and $BC$, for #. But the shortest way from $A$ to $C$ is the direct one, #, not #", 8, 5, 8)
assert "cheapest net: 8.0" in lib
says(r"costs $# + # + # = #$ but carries only # units. The other two cost # each. So # units for # and # units for # make $# + # = #$", 2, 1, 3, 6, 3, 7, 3, 6, 7, 7, 18, 49, 67)
assert one[4].endswith(" 67") and "cost and capacity: 67.0" in lib[-1]
given("One $+1$ and one $-1$ in each column", "the law")
says("One more row with the numbers # and #, and the determinants reach #. The plan sends # units one way and # the other", 10, 25, int(bad[1].split()[-1]), round(5 / 3, 3), round(10 / 3, 3))
assert "[1.667 3.333" in bad[2]
given('"at most 40 hours of driving', "an example"), says("half* of each train, # in total", 1.5), says("the matrix has the determinant #", 2), given("costs 5,000", "an example")
assert "determinant 2  trains 1.5 [0.5 0.5 0.5]" in bad[3]
given('"depot, 14:00" has an arc to "depot, 15:00"', "an example"), given("If amounts are 0.1 tons, count in units of 100 kg", "an example"), given('A `0` for "no', "an example")
given("The lanes from plant 2 and the dock in Lyon can carry 140 together, and you asked for 160", "an example"), given("All its determinants are 0, 1 or $-1$", "the theorem"), given("Each column has one $+1$ and one $-1$. So all", "the law")

# Exercises
says("Three warehouses have #, # and # units. Two stores need # and #", 30, 40, 20, 50, 35), says("if the second store needs # instead", 50)
says("$# + # + # = #$. *Needed:* $# + # = #$. There are # too many. Add a dummy store that needs #, with a freight of #", 30, 40, 20, 90, 50, 35, 85, 5, 5, 0)
says("the stores need #, and # are missing. Add a dummy warehouse with # units", 100, 10, 10), given("still have one $+1$ and one $-1$ per", "the law")
cable = {"AB": 1, "BC": 2, "CD": 1, "AD": 3, "AC": 4}
given("$AB$ 1, $BC$ 2, $CD$ 1, $AD$ 3, $AC$ 4", "the exercise"), given("takes $AB$ (1), $CD$ (1) and $BC$ (2)", "the exercise"), says("the cost is #. *Ways", 1 + 1 + 2)
given("$B$ is at 1. $C$ is at $1 + 2 = 3$ over $B$, better than 4. $D$ is at 3 directly, better than $3 + 1 = 4$ over $C$", "computed in the head"), says("which would cost # to build", 1 + 2 + 3), says("has the length # instead of #", 1 + 2 + 1, 3)
given(r"$S \to A$ 10, $S \to B$ 8, $A \to B$ 4, $A \to T$ 6, $B \to T$ 9", "the exercise")
arcs = [("S", "A", 10), ("S", "B", 8), ("A", "B", 4), ("A", "T", 6), ("B", "T", 9)]
flow = lambda arcs: round(-linprog([0, 0, 0, -1, -1], A_eq=[[1, 0, -1, -1, 0], [0, 1, 1, 0, -1]], b_eq=[0, 0], bounds=[(0, c) for *_, c in arcs]).fun, 6)
says(r"*Push:* # along $S \to A \to T$, # along $S \to B \to T$, and # along $S \to A \to B \to T$. Then $B \to T$ is full with #. In total, $# + # + # = #$ arrive", 6, 8, 1, 9, 6, 8, 1, flow(arcs))
says("because $# - # = #$ are free", 10, 7, 3), says("with $# + # = #$. So # is the largest flow", 6, 9, 15, 15)
wide = [(a, b, c + 9 * (a + b == "AT")) for a, b, c in arcs]
says("worth up to # more units", flow(wide) - 15), same(flow([(a, b, c + 9 * (a + b == "SB")) for a, b, c in arcs]), 15)
three = np.array([[9, 11, 14], [6, 15, 13], [12, 13, 6]])
given(matrix(three), "the exercise"), says("*Rows:* subtract #, # and #. *Columns:* the second one has no zero, so subtract #", *three.min(1), 2)
less = three - three.min(1)[:, None]
given(matrix(less), "computed here"), given(matrix(less - less.min(0)), "computed here")
given("row 2 has only column 1. Then row 1 takes column 2, and row 3 takes column 3", "read from the table"), says("The cost is $# + # + # = #$", 6, 11, 6, min(sum(three[i, p[i]] for i in range(3)) for p in permutations(range(3))))
says("we subtracted $# + # + # + # = #$, and no entry is negative. So no assignment is below #", 9, 6, 6, 2, 23, 23)
says("A truck to $A$ costs #, a truck to $B$ costs #, and the budget is #", 10, 25, 100)
given("$x_A + x_B = 5$ and $10x_A + 25x_B = 100$. So $15x_B = 50$, and $x_B = 3.33$ with $x_A = 1.67$", "checked next"), same([round(50 / 15, 2), round(5 - 50 / 15, 2)], [3.33, 1.67])
says("$x_B = #$ and $x_A = #$ cost $# + # = #$. With $x_B = #$ it is $# + # = #$, too much. So #", 3, 2, 20, 75, 95, 4, 10, 100, 110, 3)
given("at most one $+1$ and one $-1$. The budget adds a third entry, and it is not 1", "the law"), given(r"$\begin{bmatrix} 1 & 1 \\ 10 & 25 \end{bmatrix}$ has the determinant 15, so corners are whole numbers divided by 15", "computed next"), same(25 - 10, 15)

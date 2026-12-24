from math import exp, factorial, log

from book import given, same, says

lines = lambda name: open(f"../code/metaheuristics-and-routing-heuristics/{name}.py.out", encoding="utf-8").read().splitlines()[1:]
exact, race, pool = map(lines, ("exact", "race", "pool"))
table = {line[:24].strip(): [float(x) for x in line[24:].split()] for line in race[1:6]}

says("A van visits # places and comes back. In which order? With # places there are about $#^{46}$ tours", 40, 40, 10), same(9e45 < factorial(39) / 2 < 1.1e46, True)
says("with a proof: #. Specialists", float(exact[-1].split()[-1])), same(len(exact), 5), given("85,900 places", "the source"), says("uses the # places as its", 40), says("For our # places, the tours are #% too long on average", 40, round(table["nearest stop"][0]))

# Five places
D = [[0, 2, 3, 4, 5], [2, 0, 2, 3, 3], [3, 2, 0, 2, 4], [4, 3, 2, 0, 2], [5, 3, 4, 2, 0]]
given("| | 0 | 1 | 2 | 3 | 4 |", "names")
for i, row in enumerate(D):
    given(f"| {i} | " + " | ".join(map(str, row)) + " |", "the example")
way = lambda tour: [D[a][b] for a, b in zip(tour, tour[1:] + tour[:1])]
first = [0, 1, 2, 3, 4]
says("*The nearest place:* #, #, #, #, # and back. The length is $# + # + # + # + # = #$. The way back costs #", *first, *way(first), sum(way(first)), D[4][0])
says("remove #–# and #–#. Connect #–# and #–#. The change is $# + # - # - # = #$", 1, 2, 4, 0, 1, 4, 2, 0, D[1][4], D[2][0], D[1][2], D[4][0], D[1][4] + D[2][0] - D[1][2] - D[4][0])
says("The new tour is #, #, #, #, # and back, with a length of #", 0, 1, 4, 3, 2, sum(way([0, 1, 4, 3, 2])))

# Heat
says("With $T = #$, a tour that is # longer is accepted with the chance $e^{-0.5} = #\\%$. With $T = #$, it is $e^{-5} = #\\%$", 10, 5, round(100 * exp(-0.5)), 1, round(100 * exp(-5), 1)), says("Two steps up of # and # should be as likely as one step up of #", 3, 2, 5)
given("with a chance that goes to 1", "the source")

# The race
says("Each method gets # tries and # runs", 20000, 20), says('"Only better" is #% too long on average, but one run is #% too long', table["only better"][0], table["only better"][2]), same([table["annealing"][1], table["take out, put back"][1]], [0, 0]), same(table["take out, put back"][0] < table["annealing"][0], True)
upsets = int(race[-1].split("in ")[1].split("%")[0])
says("as good or better in #% of the cases", upsets), given("The new one is 2% better", "the example"), says("in up to # of # cases", upsets, 100)

# Savings
load, depot, between = {1: 4, 2: 3, 3: 5, 4: 4}, {1: 10, 2: 12, 3: 15, 4: 11}, {(1, 2): 6, (1, 3): 14, (1, 4): 12, (2, 3): 9, (2, 4): 13, (3, 4): 6}
says("A van holds #. The loads are #, #, # and #. The ways to the depot are #, #, # and #", 10, *load.values(), *depot.values())
given("1–2 is 6, 1–3 is 14, 1–4 is 12, 2–3 is 9, 2–4 is 13 and 3–4 is 6", "the example")
says(r"cost $# \cdot (# + # + # + #) = #$", 2, *depot.values(), 2 * sum(depot.values()))
save = {(i, j): depot[i] + depot[j] - d for (i, j), d in between.items()}
assert sorted(save, key=save.get, reverse=True)[:3] == [(3, 4), (2, 3), (1, 2)]
says("- #–# saves $# + # - # = #$. The load is $# + # = #$. Join. - #–# saves $# + # - # = #$. But the load would be #. No. - #–# saves $# + # - # = #$. The load is #. Join", 3, 4, 15, 11, 6, save[3, 4], 5, 4, 9, 2, 3, 12, 15, 9, save[2, 3], 9 + 3, 1, 2, 10, 12, 6, save[1, 2], 7)
says("with a load of #. No", 9 + 7), says("Two vans drive $# - # - # = #$", 96, 20, 16, 60)

# The pool
given(r"y_r = 1 \ \text{", "a formula"), given(r"y_r \in \{0, 1\}", "a formula")
says("runs # times, each", 300), says("the plain method gives #. Noise and many runs give #. The mix of all routes gives #", float(pool[0].split()[1]), float(pool[1].split()[-1]), float(pool[2].split(": ")[1].split()[0]))

# The promise
says("at most $#$ times the shortest length", 1.5), says("at most $#\\, T^*$", 1.5), given("$T^*/2$", "a formula"), given("in 1976", "the source"), given("In 2021", "the source"), says("closer to the best than #", 1.5), given("A heat of 10 is a lot", "an example"), says("At most # times the shortest tour", 1.5)

# Exercises
says("A–B with # and C–D with #. A turn replaces them by A–C with # and B–D with #", 14, 11, 8, 12), says("$# + # - # - # = #$. The tour gets shorter by #", 8, 12, 14, 11, 8 + 12 - 14 - 11, 5), says("$# + x < #$. So B–D must be shorter than #", 8, 14 + 11, 25 - 8)
says("makes the tour # longer. The heat is #", 3.5, 5), says("$e^{-3.5/5} = e^{-0.7} = #$", round(exp(-0.7), 3)), says(r"$e^{-3.5/T} = #$ gives $T = # / \ln # = #$", 0.1, 3.5, 10, round(3.5 / log(10), 2))
given("during the next 7 steps", "the exercise"), given("a list for 1 step, and with one for 1,000", "the exercise")
says("the cheapest tree has the length #. The cheapest pairs of its odd places cost #", 42, 15), says("is at least #, because", 42), says("at most $# + # = #$. So the shortest one is between # and #", 42, 15, 57, 42, 57), says("at most $#/# = #$ times", 57, 42, round(57 / 42, 2)), says("general promise of #", 1.5)
given("for the customers 1 to 4: {1, 2} for 28, {3, 4} for 32, {1, 3} for 39 and {2, 4} for 36", "the exercise"), given("{2, 3} for 36 and {1, 4} for 33", "the exercise"), given("a new route {1, 2, 3} have to be, together with a single trip to 4 for 22", "the exercise")
given(r"& 28 y_1 + 32 y_2 + 39 y_3 + 36 y_4 \\ \text{s.t.} \quad & y_1 + y_3 = 1 && \text{(customer 1)} \\ & y_1 + y_4 = 1 && \text{(customer 2)} \\ & y_2 + y_3 = 1 && \text{(customer 3)} \\ & y_2 + y_4 = 1 && \text{(customer 4)}", "the exercise")
says("$# + # = #$ and $# + # = #$. The first", 28, 32, 60, 39, 36, 75), says("costs $# + # = #$", 36, 33, 69), says("*With the trip to # for #,* the new route must cost less than $# - # = #$", 4, 22, 60, 22, 38)
given("This change is called 2-opt", "a name")

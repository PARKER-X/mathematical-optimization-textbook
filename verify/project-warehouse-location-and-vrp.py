import io
import sys
from contextlib import redirect_stdout
from math import comb

import numpy as np
from scipy.optimize import linprog

from book import given, same, says

sys.path.append("../code/project-warehouse-location-and-vrp")
import five_shops as shops
import sixty_customers as large
import street_by_street as streets
from warehouses import QUARTER, best_network

# Warehouses: the data
lease, room, demand, freight = (QUARTER[name] for name in ("lease", "room", "demand", "freight"))
given("| Freight per pallet | Customer 1 | Customer 2 | Customer 3 | Customer 4 |", "names")
for name, row in zip(["North", "South", "Central"], freight):
    says(f"| From {name} | # USD | # USD | # USD | # USD |", *map(int, row))
says("line such as `n1 <= #on`", 400)
given("1 if site $i$ is rented, 0 if not", "a yes or no")
says("ships every pallet over its cheapest way, rents nothing, and reports # USD", int(freight.min(axis=0) @ demand))
for words in ["For $o_i = 1$ it is", "For $o_i = 0$ it says", "$o_i \\in \\{0, 1\\}$ and $x_{ij} \\ge 0$", "If $o_i$ is 1, no", "If it is 0, the line", "$$50 \\times 400 + 40 \\times 550 + 30 \\times 350 + 40 \\times 450"]:
    given(words, "the two values of a yes or no, or data")
says("the model is complete: # variables and # lines", 3 + 3 * 4, 4 + 3)

# South and Central by hand
free = 50 * 400 + 40 * 550 + 30 * 350 + 40 * 450
says("40 \\times 450 = # \\text{ USD}", free)
says("$400 + 550 + 450 = #$ pallets and has room for #. So # pallets", 1400, room[2], 1400 - room[2])
given("ship $400 + 550 + 450", "the demand")
moves = [80 - 50, 50 - 40, 60 - 40]
says("the change costs $80 - 50 = #$ USD per pallet, for customer 2 it is $50 - 40 = #$ USD, and for customer 4 it is $60 - 40 = #$ USD", *moves)
for words in ["For customer 1 the change costs $80 - 50", "for customer 2 it is $50 - 40", "for customer 4 it is $60 - 40", "Customer 3 is cheaper", "Customer 2 it is"]:
    given(words, "the table of freight")
says("with # of its # pallets, for $300 \\times 10 = #$ USD more", 300, demand[1], 300 * min(moves))
given("for $300 \\times 10", "checked above")
says("The freight is # USD, and with leases of $42{,}000 + 48{,}000 = #$ USD the quarter costs # USD", free + 3000, 90_000, free + 3000 + 90_000)
given("leases of $42{,}000 + 48{,}000", "the leases")

costs = {}
for words, rent in [("South and Central", (1, 2)), ("North and Central", (0, 2)), ("North and South", (0, 1)), ("All three", (0, 1, 2))]:
    cost = best_network(QUARTER, rent=rent)[0]
    fixed = int(sum(lease[i] for i in rent))
    says(f"| {words} | # USD | # USD | # USD |", fixed, cost - fixed, cost)
    costs[rent] = cost
for i in range(3):
    assert best_network(QUARTER, rent=(i,)) is None
per_room = lease / room
says("its lease is # USD per pallet of room, against # USD in South and # USD in Central", *per_room)

# What to tell Robin
best, rented, pallets, _ = best_network(QUARTER)
same(best, costs[1, 2])
gap = min(costs[0, 2], costs[0, 1]) - best
says("A quarter costs # USD, # USD less than", best, gap)
says("The founder's favorite costs # USD per quarter", gap)
says("if the landlord in North went below # USD, North would come in, since then the # USD are gone", lease[0] - gap, gap)
same([best_network({**QUARTER, "lease": np.array([value, 42_000, 48_000])})[1][0] for value in (36_999, 37_001)], [1.0, 0.0])
says("$400 + 250 + 450 = #$ pallets. South ships # and could ship # more", pallets[2].sum(), pallets[1].sum(), 1000 - pallets[1].sum())
given("Central is full: $400 + 250 + 450", "the plan, checked above")
more = best_network({**QUARTER, "demand": demand + np.array([1, 0, 0, 0])})[0] - best
says("The table says # USD from Central. But Central is full, so a pallet of customer 2 has to move to South, for # USD. The answer is # USD", 50, 10, more)
given("one more pallet for customer 1", "a name")
given("a pallet of customer 2", "a name")
says("The two sites have room for # pallets, and the customers take #", 2100, demand.sum())
says("So there is room for #% more, and not for #%", 20, 21)
assert 1.2 * demand.sum() <= 2100 < 1.21 * demand.sum()
growing = {g: best_network({**QUARTER, "demand": demand * g})[1].round().tolist() for g in (1.2, 1.3)}
same(growing[1.2], [0, 1, 1])
same(growing[1.3], [1, 0, 1])
given("At 20% growth", "checked above")
given("At 30% they are impossible", "checked above")

# One site for each customer
single = min(
    sum(lease[i] for i in set(choice)) + sum(freight[i, j] * demand[j] for j, i in enumerate(choice))
    for choice in np.ndindex(3, 3, 3, 3)
    if all(sum(demand[j] for j in range(4) if choice[j] == i) <= room[i] for i in range(3))
)
says("The best cost is then # USD, which is # USD more", int(single), int(single - best))
given("worth that to customer 2", "a name")

# Two correct models
says("Customer 1 wants # pallets, and North has room for #", demand[0], room[0])
given("Customer 1 wants", "a name")
given("serving customer 1 from North", "a name")
says("pays $50{,}000 / 3 \\approx #$ USD for what costs # USD", round(lease[0] / 3), lease[0])
given("pays $50{,}000 / 3", "the lease and the part, 400 of 1,200")
says("$x_{11} \\le # \\, o_1$", 400)
weak, tight = best_network(QUARTER, whole=False, tight=False)[0], best_network(QUARTER, whole=False)[0]
says("| One line for each site | # USD | #% |", weak, 100 * (1 - weak / best))
says("| And one for each pair | # USD | #% |", tight, 100 * (1 - tight / best))
says("With # sites and # customers there are # choices", 15, 60, 2**15)
bounds = [best_network(large.data, whole=False, tight=t)[0] for t in (False, True)]
says('"at least # USD" and the second "at least # USD", while the best plan costs # USD', *map(round, bounds), round(large.cost))

# Routes: the data
says("tours of at most # crates", shops.ROOM)
given("that # USD per van and # USD per kilometer".replace("#", "60", 1).replace("#", "2", 1), "the message")
depot = {s: shops.km((s,)) // 2 for s in shops.CRATES}
says("it is # km to A, # to B, # to C, # to D and # to E", *depot.values())
sam = shops.nearest_first()
assert sorted("".join(t) for t in sam) == ["BA", "CE", "D"]
says("with # km. Now", sum(map(shops.km, sam)))
says("$2 \\times (10 + 8 + 3 + 11 + 5) = #$ km", 2 * sum(depot.values()))
given("that is $2 \\times (10 + 8 + 3 + 11 + 5)", "the distances, checked above")
says("A and B together have # crates, A and C have #", 9, 11)
says("There are #. For each one", len(shops.TOURS))
says("$3 \\times 2 \\times 1 = #$ orders", 6)
given("has $3 \\times 2 \\times 1", "the choices for each place")
given("Let $y_g$ be 1 if", "a yes or no")
given("y_g = 1 \\\\", "each shop once")
says("\\sum_g y_g \\le #", shops.VANS)
given("be its cost, 60 USD plus 2 USD per kilometer", "the message")


def price(plan, van=60):
    return van * len(plan) + 2 * sum(map(shops.km, plan))


plan = shops.cheapest()
assert sorted("".join(sorted(t)) for t in plan) == ["ADE", "BC"]
says("The answer is # USD: one van", price(plan))
two = [p for p in shops.plans(list(shops.CRATES), 3) if len(p) == 2]
same(len(two), 1)
shops.CRATES["B"] = 5
tours = {g: min(shops.permutations(g), key=shops.km) for n in range(1, 6) for g in shops.combinations(shops.CRATES, n) if sum(shops.CRATES[s] for s in g) <= 10}
old, shops.TOURS = shops.TOURS, tours
bigger = price(shops.cheapest())
shops.TOURS, shops.CRATES["B"] = old, 4
says("One crate more for shop B costs # USD", bigger - price(plan))
free_vans = shops.cheapest(van=0)
same(len(free_vans), 3)
says("by # km against #", sum(map(shops.km, free_vans)), sum(map(shops.km, plan)))
says("With # shops and at most five on a tour, there can be up to # groups", 40, sum(comb(40, n) for n in range(1, 6)))

# Street by street
given("Let $z_{ab}$ be 1 if", "a yes or no")
given("$$\\sum_a z_{as} = 1, \\qquad \\sum_b z_{sb} = 1", "each shop once")
given("The cost is 2 USD per kilometer, plus 60 USD for each street", "the message")
loose, driven = streets.solve(False)
assert sorted(streets.follow(driven)) == ["A D A", "B E C B"]
says('says "optimal, # USD"', loose)
says("# USD, where Sam pays # USD", loose, price(sam))
given("If $z_{st} = 1$, we want", "a yes or no")
says("A van holds $Q = #$ crates", 10)
given("(1 - z_{st})", "the switch in the line")
given("For $z_{st} = 0$ the right side", "a yes or no")
says("$u_D \\ge u_A + #$ and $u_A \\ge u_D + #$", 3, 5)
says("what remains is $0 \\ge #$", 8)
given("remains is $0", "the two unknowns cancel")
says("no tour can deliver more than # crates", 10)
given("in 1960", "the year of the paper, in the bibliography")
exact, driven = streets.solve(True)
same(exact, price(plan))
says("finds the plan with # USD, as the list", exact)
says("this model promises # USD, less than a third", streets.solve(True, whole=False)[0])
groups = list(shops.TOURS)
relaxed = linprog([60 + 2 * shops.km(shops.TOURS[g]) for g in groups], [[1] * len(groups)], [3], [[s in g for g in groups] for s in shops.CRATES], [1] * 5)
says("with parts of tours allowed, gives # USD at once", relaxed.fun)
given("in 1954 for a single tour through 49 cities", "the paper and its history, in the bibliography")

# Savings
given("Clarke and Wright, 1964", "the year of the paper, in the bibliography")
given("$2 d_{0s} + 2 d_{0t}$, where $0$ is the depot", "there and back, twice")


def saved(a, b):
    return depot[a] + depot[b] - (shops.km((a, b)) - depot[a] - depot[b])


says("$10 + 11 - 1 = #$ km, the largest of all. For B and E it is $8 + 5 - 7 = #$ km. For A and C, and for C and D, it is # km each. All others save # km or nothing", saved("A", "D"), saved("B", "E"), 4, 2)
given("the saving is $10 + 11 - 1", "the distances")
given("it is $8 + 5 - 7", "the distances")
same([saved("A", "C"), saved("C", "D")], [4, 4])
same(sorted({saved(*p) for p in [("A", "B"), ("A", "E"), ("B", "C"), ("B", "D"), ("C", "E"), ("D", "E")]}), [0, 2])
says("Join A and D: # crates, which fit. Join B and E: # crates, which fit. A and C would bring C into the tour with A and D, and # crates", 8, 6, 14)
says("with # crates together. B and C would make #", 14, 12)
three = [("A", "D"), ("B", "E"), ("C",)]
says("three vans, # km, # USD. That is much better than Sam's # USD, and not as good as the best plan with # USD", sum(map(shops.km, three)), price(three), price(sam), price(plan))

out = io.StringIO()
with redirect_stdout(out):
    import forty_shops as forty
costs = [forty.cost(t) for t in (forty.nearest_first(), forty.savings(), forty.tours)]
same([len(forty.nearest_first()), len(forty.savings()), len(forty.tours)], [8, 8, 8])
says("All three need # vans, and with # crates and # in each van fewer are not possible", 8, forty.crates.sum(), forty.ROOM)
assert forty.crates.sum() > 7 * forty.ROOM
says("The savings method is #% cheaper than Sam's rule, and OR-Tools #%", *(100 * (1 - c / costs[0]) for c in costs[1:]))
given("With 40 shops the list", "the number of shops in the listing")
given("places that are 20 minutes apart", "an example")
given("A plan that saves 3 km", "an example")

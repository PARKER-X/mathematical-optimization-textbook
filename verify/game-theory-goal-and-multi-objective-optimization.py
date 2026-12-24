from itertools import permutations

from scipy.optimize import linprog

from book import given, same, says

lines = lambda name: open(f"../code/game-theory-goal-and-multi-objective-optimization/{name}.py.out", encoding="utf-8").read().splitlines()[1:]
guard, roads, goals, tree = map(lines, ("guard", "roads", "goals", "tree"))

# Trucks
A = [[4, 1], [2, 5]]
says("| park | # | # |", *A[0]), says("| beach | # | # |", *A[1])
says("goes to the park, and you win #. If you always go to the park, the rival goes to the beach, and you win #", min(A[1]), min(A[0]))
half = [0.5 * A[0][j] + 0.5 * A[1][j] for j in (0, 1)]
says(r"you win $# \cdot # + # \cdot # = #$ on average", 0.5, 4, 0.5, 2, half[0]), says(r"at the beach, you win $# \cdot # + # \cdot # = #$", 0.5, 1, 0.5, 5, half[1]), says("Now you win #", 3)
says('Against "park" you win $#p + #(# - p) = # + #p$. Against "beach" you win $p + #(# - p) = # - #p$', 4, 2, 1, 2, 2, 5, 1, 5, 4)
given(r"2 + 2p = 5 - 4p, \quad \text{so } p = \tfrac{1}{2}, \\ & \text{and you win } 3", "computed next"), same([2 + 2 * 0.5, 5 - 4 * 0.5], [3, 3])
says("you win $#q + (# - q) = # + #q$. If you are at the beach, $#q + #(# - q) = # - #q$", 4, 1, 1, 3, 2, 5, 1, 5, 3)
given(r"1 + 3q = 5 - 3q, \quad \text{so } q = \tfrac{2}{3}, \\ & \text{and you win } 3", "computed next"), same([1 + 3 * 2 / 3, 5 - 3 * 2 / 3], [3, 3])
says("You can be sure of #, and", 3), says("both numbers are #.*", 3)
given(r"\sum_i p_i = 1, \quad p \ge 0", "a formula"), given(r"\sum_j q_j = 1, \quad q \ge 0", "a formula"), given("in 1928", "the source")

# The guard
says("the thief takes #, # or # thousand", 9, 6, 3), given("$L_i (1 - p_i)$", "a formula"), given("$p_i = 1 - v/L_i$, and the sum must be 1", "a formula")
all3, two = 2 / (1 / 9 + 1 / 6 + 1 / 3), 1 / (1 / 9 + 1 / 6)
given(r"3 - v \left( \tfrac{1}{9} + \tfrac{1}{6} + \tfrac{1}{3} \right) = 1", "a formula"), says(r"\quad\Rightarrow\quad v = #. $$ But the third station holds only #. Nobody can take # there", round(all3, 2), 3, round(all3, 2))
given(r"2 - v \left( \tfrac{1}{9} + \tfrac{1}{6} \right) = 1", "a formula"), says(r"v = # \\ & \text{and } p = (#,\ #,\ #)", two, round(1 - two / 9, 3), round(1 - two / 6, 3), 0), says("gets # at the first two, and only # at the third", two, 3)
assert "[0.6 0.4 0. ]" in guard[0] and "3.6" in guard[0]

# Prices
says("| high | #, # | #, # |", 10, 10, 2, 14), says("| low | #, # | #, # |", 14, 2, 5, 5), says("better for you: # instead of #. If the other is low, low is better again: # instead of #. So both choose low, and both get #. *Yet both would like # and # more", 14, 10, 5, 2, 5, 10, 10), given("in 1950", "the source")

# Roads
says('title="# drivers and', 4000), says("Every morning, # drivers", 4000), says("takes (cars)/# minutes. A wide road always takes # minutes", 100, 45), says("That is $#/# + # = #$ minutes", 2000, 100, 45, 65), says("that takes $# + # = #$ minutes", 20, 20, 40), says("all # use both narrow roads: $# + # = #$ minutes. Going back alone does not help: $# + # = #$", 4000, 40, 40, 80, 40, 45, 85), says("needs # minutes more", 80 - 65), given("from 1968", "the source"), says("bring back the # minutes", 65)
assert "65 minutes" in roads[0] and "80 minutes" in roads[1]
alone = [6, 12, 42]
share = [0, 0, 0]
for order in permutations(range(3)):
    paid = 0
    for i in order:
        share[i] += max(alone[i] - paid, 0) / 6
        paid = max(paid, alone[i])
says("they would pay #, # and # USD, and together the taxi costs #", *alone, 42), says("for #, is used by all three: # each. The next # are shared by two, and the last # are for one. So they pay #, # and #", 6, 2, 6, 30, *(round(s, 9) for s in share))
given("it is worth 100 to you", "the example"), given("say 80. This changes something only if the highest of the others lies between 80 and 100. Then you lose something that you would have got for less than 100", "the example"), given("say 120. This changes something only if another one lies between 100 and 120", "the example"), given("in 1961", "the source")

# The front
plans = dict(A=(10, 100), B=(18, 82), C=(30, 40), D=(22, 90), E=(45, 28), F=(60, 22), G=(38, 60), H=(26, 70))
says("| milliseconds | # | # | # | # | # | # | # | # |", *(p[0] for p in plans.values())), says("| USD an hour | # | # | # | # | # | # | # | # |", *(p[1] for p in plans.values()))
beaten = {a for a, x in plans.items() for y in plans.values() if y != x and y[0] <= x[0] and y[1] <= x[1]}
assert beaten == {"D", "G"} and plans["B"] < plans["D"] and plans["C"] < plans["G"]
given("cost $1 - w$", "a formula")
score = lambda name: 0.75 * plans[name][0] + 0.25 * plans[name][1]
says(r"At $w = #$, A has $# \cdot # + # \cdot # = #$. C has $# \cdot # + # \cdot # = #$, too. And B has $# \cdot # + # \cdot # = #$", 0.75, 0.75, 10, 0.25, 100, score("A"), 0.75, 30, 0.25, 40, score("C"), 0.75, 18, 0.25, 82, score("B"))
says("within # milliseconds, B is the cheapest plan, at # instead of #", 20, 82, 100)

# Targets
given('"at least 750"', "the example"), given(r"$2x + y \le 40$ and $x + 2y \le 50$", "the example"), given("a profit $30x + 20y$ of at least 750, $x$ at least 15, and $y$ at most 12", "the example"), given(r"30x + 20y + d_1 &\ge 750 \\ x + d_2 &\ge 15 \\ y - d_3 &\le 12", "the example")
room = dict(A_ub=[[2, 1], [1, 2]], b_ub=[40, 50])
says("the most possible profit is #", round(-linprog([-30, -20], **room).fun))
says("One USD of profit counts #, a missing $x$ counts #, and a $y$ too much counts #", 1, 15, 10)
assert goals[0].split()[4:8] == ["15,", "y", "10,", "profit"] or "x 15, y 10, profit 650" in goals[0]
says("The best plan is $(#, #)$. The profit is #, and the other two wishes are met. The penalty is #", 15, 10, 30 * 15 + 20 * 10, 750 - 650)
assert "x 10, y 20, profit 700, missed [50.  5.  8.]" in goals[2]
says("as close to # as possible", 750), says("gives $(#, #)$ with #, and nothing", 10, 20, 700), says("missed by # and #. In the prices above, that costs $# + # + # = #$", 5, 8, 50, 75, 80, 50 + 15 * 5 + 10 * 8), says("the last # USD", 50)
front = [round(-linprog([-30, -20], bounds=[(0, None), (0, y)], **room).fun) for y in (20, 16, 12, 8, 4)]
says("less of $y$ cost # USD", 20), same([a - b for a, b in zip(front, front[1:])], [20] * 4)

# The score
says("A costs # thousand USD and needs # days. B costs # and needs # days. Cost counts #% and time #%", 100, 6, 105, 2, 60, 40)
given("numbers from 0 (best) to 1 (worst)", "a rule"), says(r"- A: cost #, days #. Score $# \cdot # + # \cdot # = #$. - B: cost #, days #. Score $#$", 0, 1, 0.6, 0, 0.4, 1, 0.4, 1, 0, 0.6)
says("the worst cost is now #, and so B's cost becomes $#/# = #$: - A: still #. - B: $# \\cdot # + # \\cdot # = #$", 150, 5, 50, (105 - 100) / (150 - 100), 0.4, 0.6, 0.1, 0.4, 0, 0.6 * 0.1)
given('"60%" had no meaning', "the example"), says("If a day less is worth # USD, then B is worth # more and costs # more", 1000, 1000 * (6 - 2), 5000)

# The tree
says("boom with the chance # or go bust with #", 0.4, 0.6), given("| expand | 200 | −80 |", "the example"), says("| stay | # | # |", 90, 30)
says(r"expand is worth $# \cdot # - # \cdot # = #$ on average, and stay $# \cdot # + # \cdot # = #$", 0.4, 200, 0.6, 80, 32, 0.4, 90, 0.6, 30, 54)
says(r"stay in a bust: $# \cdot # + # \cdot # = #$. So no information in the world is worth more than $# - # = #$", 0.4, 200, 0.6, 30, 98, 98, 54, 44)
says("goes well with the chance #. Before a bust, it still goes well with #", 0.8, 0.25)
says(r"Imagine # companies like this one. # of them see a boom, and # a bust. The pilot goes well in $# \cdot # = #$ of the first and in $# \cdot # = #$ of", 100, 40, 60, 0.8, 40, 32, 0.25, 60, 15)
expand, stay = (32 * 200 - 15 * 80) / 47, (32 * 90 + 15 * 30) / 47
says(r"# companies get good news, and # of them see a boom. So after good news, the chance for a boom is $#/# = #$", 47, 32, 32, 47, round(32 / 47, 3)), says(r"worth $(# \cdot # - # \cdot #)/# = #$, and stay is worth $(# \cdot # + # \cdot #)/# = #$", 32, 200, 15, 80, 47, round(expand, 1), 32, 90, 15, 30, 47, round(stay, 1))
worse, calm = (8 * 200 - 45 * 80) / 53, (8 * 90 + 45 * 30) / 53
says("# companies get bad news, and only # see a boom", 53, 8), says(r"Expand is worth $(# \cdot # - # \cdot #)/# = #$, and stay $(# \cdot # + # \cdot #)/# = #$", 8, 200, 45, 80, 53, round(worse, 1), 8, 90, 45, 30, 53, round(calm, 1))
says(r"# \cdot # + # \cdot # = #. $$ Without the pilot it was #. So the pilot is worth up to # thousand", 0.47, round(expand, 2), 0.53, round(calm, 2), round(0.47 * expand + 0.53 * calm, 1), 54, 18.7)
given('If a model contains "0.6"', "an example")

# Exercises
M = [[6, 3, 5], [2, 1, 4], [7, 2, 8]]
given("| | 1 | 2 | 3 |", "names")
for i, row in enumerate(M):
    given(f"| {i + 1} | " + " | ".join(map(str, row)) + " |", "the exercise")
says("*The worst of each row:* #, # and #. The best of these is #, in row #", *map(min, M), 3, 1), says("*The most in each column:* #, # and #. The other player can hold you at #, in column #", *(max(row[j] for row in M) for j in range(3)), 3, 2)
says("Both numbers are #. So row # and column # are", 3, 1, 2), says("Row # has the largest numbers, # and #, but they never happen: the other player would answer with column #", 3, 7, 8, 2)
given('title="A promise of 200 milliseconds"', "the exercise"), given("take at most 200 milliseconds", "the exercise"), given("$|T - 200|$", "the exercise"), given(r"Let $d \ge 0$ be the time above the target: $T - d \le 200$", "the exercise"), given("Then $d = 0$ whenever", "the exercise"), given("*faster* than 200", "the exercise")
says("You win # (both at the park), # (you park, rival beach), # (you beach, rival park) or # (both at the beach)", 3, 0, 1, 4)
given(r"$3p + (1 - p) = 4(1 - p)$, so $1 + 2p = 4 - 4p$ and $p = 0.5$. The value is 2", "computed next"), same([3 * 0.5 + 0.5, 4 * 0.5], [2, 2]), given(r"$3q = q + 4(1 - q)$, so $3q = 4 - 3q$ and $q = 2/3$", "computed next"), same([3 * 2 / 3, 2 / 3 + 4 / 3], [2, 2]), says("You win # whatever", 2), says("every day, too, and win #. But as long as you stay with your mix, you still win #", 3, 2)
given("(100, 6), (115, 4), (120, 5) and (110, 6)", "the exercise"), says("in both: # against #, and # against #", 120, 115, 5, 4), says("costs # more and saves # days. So take it if a day is worth more than #", 15, 2, 7.5)
says("C costs # and needs # days", 150, 6)

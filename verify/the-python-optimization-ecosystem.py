from book import given, same, says

lines = lambda name: open(f"../code/the-python-optimization-ecosystem/{name}.py.out", encoding="utf-8").read().splitlines()[1:]
file, arrays = lines("one_file"), lines("arrays")
for line in lines("one_model"):
    assert "2600.0" in line and "40" in line and "20" in line
assert lines("integers") == ["OPTIMAL 38 21 2570.0"]
same([38 * 40 + 21 * 50, 21 % 7, 2 * 38 + 21 <= 100, 38 + 42 <= 80], [2570, 0, True, True])

says("with # machine hours and # assembly hours", 100, 80), says('"a multiple of #"', 7)
says("the pumps have the factor #", 1), says("has the right sides, # and #", 99, 80)
cbc, highs = (line.split()[1:] for line in file[-2:])
says("CBC says # valves and # pumps. HiGHS says # and #", *map(float, cbc[:2] + highs[:2])), says("would now plan # valves", float(highs[0])), given("the same value, −2,585", "read below")
same([float(cbc[2]), float(highs[2]), -40 * 39 - 50 * 20.5], [-2585] * 3)
says("Here # depots supply # shops. That is # variables", 200, 500, 200 * 500), says("A full table has # million numbers. Only # of them", 70, 200000)
same([int(arrays[0].split()[-1]), int(arrays[1].split()[-1])], [70_000_000, 200_000])
given("| CVXPY | language | bowls | Apache 2.0", "a name")
given("| both | jobs, shifts, routes | Apache 2.0", "a name")
given("| engine | straight, whole numbers | EPL 2.0", "a name")
given("valleys with a proof | Apache 2.0", "a name")
given("| Clarabel | engine | bowls | Apache 2.0", "a name")
given("stops at a resting place | EPL 2.0", "a name")
given("MIT, BSD, Apache 2.0:", "a name")
given("EPL 2.0: the same", "a name")
given("`pumps machine 1.0` says", "a name")

# Where does the number go?
says(r"Take # depots and # shops, all counted from #. There are $# \cdot # = #$ variables. Depot $i$ to shop $j$ is variable number $#i + j$. So depot # to shop # is variable $# \cdot # + # = #$", 2, 3, 0, 2, 3, 6, 3, 1, 2, 3, 1, 2, 5)
says("The depots have rows # and #, and the shops rows #, # and #. So variable # stands in row # for its depot, and in row $# + # = #$", 0, 1, 2, 3, 4, 5, 1, 2, 2, 4), says("We store (#, row #, column #) and (#, row #, column #)", 1, 1, 5, 1, 4, 5)
says(r"A full table has $# \cdot # = #$ numbers, and we store $# \cdot # = #$ entries", 5, 6, 30, 2, 6, 12), says("a full table with # bytes for each number needs # megabytes. The # entries with three numbers each need #", 8, 700 * 100_000 * 8 / 1e6, 200_000, 200_000 * 3 * 8 / 1e6)

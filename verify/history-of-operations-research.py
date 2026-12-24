import sys
from itertools import permutations
from math import factorial

from book import given, same, says

sys.path.append("../code/history-of-operations-research")
from kiosk import COST, PRICE, best, demand, profit

says("for # USD each and sells them for # USD", COST, PRICE)
says(r"$$ #, \; #, \; #, \; #, \; #, \; #, \; #, \; #, \; #, \; # $$", *demand)
says("The quietest day had # customers and the busiest #", min(demand), max(demand))
says("The average is #, so # is a reasonable", sum(demand) / 10, 50)
says("It seems natural to buy #", 50)
says("too many costs # USD. A sandwich too few costs # USD", COST, PRICE - COST)
says("If the owner had bought # every morning, the average profit would have been # USD a day. With # it would have been # USD", 50, profit(50), best, profit(best))
same(best, 55)

given(r"\sqrt{\frac{2KD}{h}}", "Harris' formula")
same((4 * 2) ** 0.5, 2 * 2**0.5)
given("explode 100 feet under water", "slide-rule-strategy")
given("set the charges to about 25 feet", "slide-rule-strategy, or-in-the-atlantic")


def lost(convoys):
    return 4 * convoys / 2


says("Suppose # ships must cross, each convoy that is found loses # ships", 120, 4)
says("With # convoys of # ships, # are found, and # ships are lost", 4, 120 / 4, 4 / 2, lost(4))
says("With # convoys of # ships, # is found, and # ships are lost", 2, 120 / 2, 2 / 2, lost(2))

given("There were 77 foods", "diet-history")
given("about 120 working days between them. The result was only 24 cents", "diet-history")
given("round trip through 49 cities", "dantzig-fulkerson-johnson-1954")
trips = factorial(48) // 2
assert len(str(trips)) > 60, len(str(trips))
given("has more than 60 digits", "48! / 2, in the lines above")
given("Karp's list has 21 problems", "karp-list")
given("on 1,892 problems with whole numbers", "bixby-2012")
given("more than 29,000 times faster", "bixby-2012")
given("about 50 times faster again", "koch-2022")

given("300 million USD over three years", "subramanian-1994")
given("1.4 billion USD over three years", "smith-1992")
given("55,000 drivers", "holland-2017")
given("300 to 400 million USD a year", "holland-2017")
given("1.5 billion USD less tied up", "farasyn-2011")
given("2.1 to 3.0 billion USD in four years", "carlson-2012")

given("arrive, and there are 20 doors", "an example")
given("With 300 stops and 18 vans", "an example")
given("The median pay in the United States was 88,940 USD", "bls-or-analysts")
given("needed 50 buses fewer out of about 650. That saved about 5 million USD", "stone-2020")
given("84 percent of the 125 schools, and at 17 elementary schools", "decosta-klipa-2017")

minutes = [[12, 18, 9], [14, 10, 16], [8, 15, 13]]
ways = [sum(minutes[i][j] for i, j in enumerate(way)) for way in permutations(range(3))]
says("we also tried all # ways ourselves, and the library is right: # minutes is the best", len(ways), min(ways))
assert 2e18 < factorial(20) < 3e18
says("With # drivers there are more than two billion billion ways", 20)
given("The 49 cities are still", "dantzig-fulkerson-johnson-1954")

# --- Years, each with the source cited beside it
YEARS = """
showed in 1909 that calls | mactutor-erlang
In 1917 he published | mactutor-erlang
That was in 1913 | harris-1913
found again in 1988 | erlenkotter-1990
In 1928 John von Neumann | von-neumann-1928
In 1939 a plywood trust | mactutor-kantorovich
In 1975 he and Tjalling | nobel-1975
In the late 1930s Britain | slide-rule-strategy
forces in 1940, and moved to the Royal Air Force's Coastal Command in 1941 | slide-rule-strategy
In 1947 George Dantzig | dantzig-2002, bixby-2012
George Stigler from 1945 | stigler-1945
In 1951 Harold Kuhn | cottle-2012
thesis in 1939. They | cottle-2012
In the 1950s Richard Bellman | mactutor-bellman, bellman-1954
Forty-nine cities, 1954 | dantzig-fulkerson-johnson-1954
Airlift of 1948 and 1949 | vahrenkamp-2023
In 1960 Ailsa Land | land-doig-1960
In 1964 G. Clarke | clarke-wright-1964
in 1971 and 1972 | cook-1971, karp-1972
proved in 1979 | khachiyan-1980
in 1984 Narendra | karmarkar-1984
from 2001 to 2020 | koch-2022
in stock in 2009 | farasyn-2011
in May 2025 | bls-or-analysts
In 2017 researchers from MIT | stone-2020
it promised 120 buses fewer | stone-2020
"""
for line in YEARS.strip().splitlines():
    words, source = line.split(" | ")
    given(words, source)

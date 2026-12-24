import json
import os
import random
import re
import shlex
import shutil
import subprocess
import sys
from concurrent.futures import ThreadPoolExecutor
from fractions import Fraction as F
from math import ceil
from pathlib import Path
from tempfile import TemporaryDirectory

from scipy.optimize import linprog

from book import given, same, says

CUTOPT = Path("../code/four-shippable-or-micro-saas-blueprints/cutopt")
sys.path.append(str(CUTOPT))
from optimization.by_hand import plan_by_hand
from optimization.columns import Columns, round_up
from optimization.job import Bar, Job, Piece
from optimization.patterns import BestPattern, full_patterns
from optimization.planner import make_plan
from scripts.show_six_gates import SIX_GATES

INCH = 64
source = {name: (CUTOPT / name).read_text("utf-8") for name in ["backend/shapes.py", "backend/settings.py", "backend/accounts.py", "optimization/tests/test_planner.py", "vercel.json"]}

# Saturday
hand, best = plan_by_hand(SIX_GATES), make_plan(SIX_GATES)
new = lambda plan: sum(times for pattern, times in plan.cuts if pattern.bar == 0)
assert (new(hand), new(best), len(hand.cuts), len(best.cuts)) == (7, 6, 6, 2) and best.best
bar = SIX_GATES.bars[0]
says("A bar is # feet long and costs # USD", F(bar.length, 12 * INCH), F(bar.price, 100))
says("compare: # USD, six new bars", F(best.cost, 100))
says('"# USD less than cutting', F(hand.cost - best.cost, 100))
says("The post of # inches is # steps, and the blade of # inch is #", F(SIX_GATES.pieces[0].length, INCH), SIX_GATES.pieces[0].length, F(SIX_GATES.blade, INCH), SIX_GATES.blade)

# What one shop gains
bars, price, saved, hours, wage, fee = 150, 64, F(2, 100), 8, 40, 49
says("buys # bars a month at # USD each. That is # USD of steel", bars, price, bars * price)
says("plans # hours a month and that an hour of theirs is worth # USD", hours, wage)
says("Take #%", 100 * saved)
says(r"$$ # \cdot # = # \text{ USD}", 0.02, bars * price, saved * bars * price, 4, 40, F(hours, 2) * wage)
says("# hours are saved", F(hours, 2))
gain = saved * bars * price + F(hours, 2) * wage
says("Together that is # USD a month. With a price of # USD", gain, fee)
assert 7 <= gain / fee < 7.3
says(r"\frac{#}{# \cdot #} \approx #", fee, 0.02, price, float(fee / (saved * price)))
says("so from # bars a month", ceil(fee / (saved * price)))

# Requirements and architecture
limit = float(re.search(r"solve_seconds: float = (\d+)", source["backend/settings.py"])[1])
says("answer within about # seconds", round(limit))
says("the optimizer gets # seconds and then returns", round(limit))
says("A request that ends after # seconds", round(limit))
says("back before the # seconds begin", round(limit))
says("a plan after about # seconds", round(limit))
says("The product gives them #", round(limit))
says("| about # seconds, and we set the limit to # |", round(limit), int(re.search(r'"maxDuration": (\d+)', source["vercel.json"])[1]))
says("took the full # seconds", round(limit))
says("A plan takes at most # seconds", round(limit))
says("The solve is limited to # seconds", round(limit))
exact = lambda number: F(number) == F(str(number))
assert exact(54.75) and not exact(0.1) and not exact(3.2)
given("Computers store 54.75 exactly, but not 0.1 and not 3.2", "checked above")
given("1/64 of an inch or a tenth", "the step we chose")
given("there is no need to look at every 1/64", "the step we chose")
blade, half = F(1, 4), 49 + F(7, 8)
given("A blade that is 1/4 inch wide", "the data of the example")
given("Two pieces of 49 7/8 inches fit on a bar of 100 inches", "the data of the example")
says("$$ # + # + # = #.", half, blade, half, 2 * half + blade)
given("$2 \\cdot 50.125 = 100.25$ inches", "checked in the next line")
assert half + blade == F("50.125") and 2 * (half + blade) == F("100.25")
says(r"$# \le # + #$ holds", 2 * (half + blade), 100, blade)
says("Two pieces of # inches need $#$ inches", 50, 2 * (50 + blade))
halves = lambda length: Job((Piece("half", length, 2),), (Bar("bar", 100 * INCH, 1),), 16)
assert make_plan(halves(49 * INCH + 56)).bars == 1 and make_plan(halves(50 * INCH)).bars == 2

# Backend
shapes = source["backend/shapes.py"]
given('"all pieces longer than 50 inches"', "an example of a question")
says("a whole number of at least #", int(re.search(r"quantity: int = Field\(ge=(\d+)", shapes)[1]))
given('the text "6" is not accepted for the number 6, and 10.5 steps are refused', "an example, tested in test_api.py")
says("At most # kinds of pieces and # pieces in all", int(re.search(r"max_length=(\d+)\)\n    bars", shapes)[1]), 5000)
assert "> 5_000" in shapes and "le=200_000" in shapes
accounts = source["backend/accounts.py"]
assert "WORK = 2**15" in accounts and "r=8, p=3" in accounts and "token_urlsafe(32)" in accounts and "15 * 60" in accounts
says("slow and needs # MB of memory", F(128 * 2**15 * 8, 2**20))
given("It has 32 random bytes", "token_urlsafe(32), checked above")
given("lock the account for 15 minutes", "checked above")
given("gets status 409", "a status of HTTP")
given('"job pieces 1 length: ', "a message of the backend, tested in test_api.py")

# Frontend
given("From 54 3/4 to steps", "an example of a length")
given("types 54 3/4, not 54.75", "the same length twice")
says("certainly not #", F(219, 4) * INCH)
lengths = (CUTOPT / "frontend/src/lengths.ts").read_text("utf-8").splitlines()
assert 38 <= len(lengths) <= 42
given("requirement R4 in 40 lines", "the length of lengths.ts, checked above")
given("such as 1/3 of an inch", "an example")
assert "steps < 700" in (CUTOPT / "frontend/src/lengths.test.ts").read_text("utf-8")
given("every length below 700 steps", "checked above")
given('Type "54 " on the way to "54 3/4", and the program removes the space, because 54 is', "an example")
given('"Length, in of piece 3"', "an example of a label")
given("If that is 3 USD", "an example")

# Fifty tables
rail, leg, bar = 39, 30, 100
tables = Job((Piece("rail", rail * INCH, 100), Piece("leg", leg * INCH, 200)), (Bar("bar", bar * INCH, 1),), 8)
given("A shop makes 50 tables. Each needs 2 rails of 39 inches and 4 legs of 30 inches, cut from bars of 100 inches with a blade of 1/8 inch", "the data of the example")
says("In all, that is # rails and # legs", 50 * 2, 50 * 4)
assert bar - 2 * (rail + F(1, 8)) < 22 < leg
given("leave less than 22 inches", "checked above")
says("That is # bars. Then # legs fit on each further bar", F(100, 2), 3)
given("so the 200 legs need $\\lceil 200/3 \\rceil = 67$ bars", "checked in the next line")
assert ceil(F(200, 3)) == 67
says("Together: # bars", plan_by_hand(tables).bars)
given("$$ \\begin{aligned} & 39 + 30 + 30 + 2 \\cdot 0.125 \\\\ & \\quad = 99.25", "checked in the next line")
assert rail + 2 * leg + 2 * F(1, 8) == F("99.25")
given("give 100 rails and 200 legs", "one rail and two legs from each of a hundred bars")
says("That is # bars less", plan_by_hand(tables).bars - make_plan(tables).bars)
says("With # pieces and # bars these are # yes-or-no decisions", 300, 117, 300 * 117)
assert sorted(p.counts for p in full_patterns(tables, 1000)) == [(0, 3), (1, 2), (2, 0)]

# The model
given(r"$i = 1, \dots, m$", "how the pieces are numbered")
given(r"x_p,\, u_i \ge 0 \text{ and whole", "nothing is cut a negative number of times")
given("found the answer in 1961", "the year of the paper")
given(r"$\pi_i \ge 0$", "the sign of a shadow price")
given(r"$\mu_b \le 0$", "the sign of a shadow price")
given(r"a_i \ge 0 \text{ and whole", "nothing is cut a negative number of times")

# Column generation by hand
def master(patterns):
    lp = linprog([1] * len(patterns), [[-p[i] for p in patterns] for i in range(2)], [-100, -200])
    return lp.fun, -lp.ineqlin.marginals

cost, value = master([(2, 0), (0, 3)])
same(value[0], 1 / 2)
same(value[1], 1 / 3)
given("Take the 100 rails and 200 legs again, and count in bars, so that each bar costs 1", "the data of the example")
given(r"uses $100/2 = 50$ and $200/3 \approx 66.7$ bars, together about 116.7", "checked in the next line")
assert round(200 / 3, 1) == 66.7 and round(cost, 1) == 116.7
given(r"$\pi_{\text{rail}} = 1/2$", "checked above")
given(r"$\pi_{\text{leg}} = 1/3$", "checked above")
given(r"\frac{1}{2} + 2 \cdot \frac{1}{3} = \frac{7}{6} > 1", "checked in the next line")
assert F(1, 2) + 2 * F(1, 3) == F(7, 6)
best_value = BestPattern(tables).find([1 / 2, 1 / 3])[0]
same(best_value[0], 7 / 6)
assert best_value[1].counts == (1, 2)
cost, _ = master([(2, 0), (0, 3), (1, 2)])
same(cost, 100)
given("uses only the new pattern, 100 times, and costs 100", "checked above")
given(r"\pi_{\text{leg}} = 1/3$. One rail and two legs are worth exactly 1, three legs also 1, two rails only $2/3$", "checked in the next lines")
assert [F(p[0] + p[1], 3) for p in [(1, 2), (0, 3), (2, 0)]] == [1, 1, F(2, 3)] and F(100 + 200, 3) == 100
given("no plan costs less than 100 bars", "checked above")
given("Our plan has whole bars and costs 100", "checked above")

# The program
given("The entry for 240 inches and the entry for 71 1/2 inches", "the bars of the six gates")
def bundles(n):
    sizes, size = [], 1
    while n:
        sizes.append(min(size, n))
        n -= sizes[-1]
        size *= 2
    return sizes
assert bundles(13) == [1, 2, 4, 6]
given("If 13 feet are needed", "an example")
given("offer a single foot 13 times. It offers bundles of 1, 2, 4 and 6. Every number from 0 to 13", "checked above")
says("For # equal pieces, # bundles are enough", 5000, len(bundles(5000)))
given("every entry is 0", "how the table begins")
given("a multiple of 1/8 inch", "an example")
largest = 60 * len(bundles(5000 // 60)) * 200_000
says("the largest table needs about # MB", round(largest / 1e6))
helped = 0
for seed in range(8):  # orders with one kind of bar: the floor is not a whole number of bars, and rounded up it is reached
    r = random.Random(seed)
    order = Job(tuple(Piece(str(i), r.randint(48, 440) * 16, r.randint(1, 20)) for i in range(12)), (Bar("bar", 240 * INCH, 6400),), 8)
    floor = Columns(order, [p for p, _ in plan_by_hand(order).cuts]).improve(until=float("inf"))
    helped += floor < round_up(floor, order) - 1 and make_plan(order).cost == round_up(floor, order)
assert helped >= 7
says("If every bar costs # USD, every plan costs a multiple of # USD. A floor of # USD is then really a floor of #", 64, 64, 350, ceil(F(350, 64)) * 64)
given('"cut 12.4 bars like this"', "an example")
given("12.4 bars of one pattern and 3.7 of another. Cut 12 and 3", "an example")
assert "range(40)" in source["optimization/tests/test_planner.py"]
given("On 40 small random orders", "checked above")
lines = (CUTOPT / "scripts/show_benchmark.py.out").read_text("utf-8").splitlines()[3:]
rows = [re.findall(r"[\d.]+", line) for line in lines]
assert len(rows) == 5
assert all(1 <= float(r[2]) <= 4.04 for r in rows)
given("It saves between 1% and 4%", "the output of show_benchmark.py, checked above")
assert sum(int(r[3]) for r in rows) >= 15
says("in most of the # orders", sum(int(r[4]) for r in rows))
says("prices of # and # USD combine", 64, 41)
assert all(float(r[5]) <= 1.2 for r in rows)
given("on average about 1% above the floor, or less", "the output of show_benchmark.py, checked above")
given("We gave each order 4 seconds", "seconds=4 in show_benchmark.py")

# Deployment, from the pages cited beside the numbers
given("Python 3.12 or newer", "pyproject.toml")
given("| 500 MB for Python", "the documentation of Vercel")
given("| about 107 MB, most of it", "the size of the package that vercel build made on our computer")
given("| 300 seconds by default; up to 800 on the Pro plan", "the documentation of Vercel")
given("| 4.5 MB by default", "the documentation of Vercel")
given("| 2 GB by default", "the documentation of Vercel")
given("with PostgreSQL 18.4", "the version we tried")
given("with version 62 of", "the version we tried")
given("at the time, 69.8, stopped", "the version we tried")
says("A free customer has # plans in # days", int(re.search(r"free_plans: int = (\d+)", source["backend/settings.py"])[1]), 30)

# The course at the end: every command prints what the page shows, with only the files of the lessons so far
runs = json.loads(Path("../src/data/cutopt-course-runs.json").read_text("utf-8"))


def printed(at: int) -> str:
    with TemporaryDirectory() as folder:
        for run in list(runs.values())[: at + 1]:
            for file in [*run["files"], "optimization/__init__.py", "backend/__init__.py"]:
                (Path(folder) / file).parent.mkdir(parents=True, exist_ok=True)
                shutil.copy(CUTOPT / file, Path(folder) / file)
        program, *words = shlex.split(list(runs.values())[at]["command"].removeprefix("uv run "))
        start = {"python": [sys.executable], "pytest": [sys.executable, "-m", "pytest"]}.get(program) or [shutil.which(program)]
        done = subprocess.run([*start, *words], cwd=folder, capture_output=True, text=True, encoding="utf-8", env={**os.environ, "PYTHONIOENCODING": "utf-8", "PYTHONDONTWRITEBYTECODE": "1", "DATABASE_URL": "sqlite://"})
        assert done.returncode == 0, done.stdout + done.stderr
    counted = re.search(r"\d+ passed", done.stdout) or re.search(r"pass \d+\s+\S*\s*fail \d+", done.stdout)
    return re.sub(r"\s+\S*\s*fail", "\nfail", counted[0]) if counted else done.stdout.strip()


assert runs["deploy"]["output"] == (CUTOPT.parent / "cutopt.out").read_text("utf-8").splitlines()[1]
quick = [at for at, name in enumerate(runs) if name not in ("deploy", "screens")]  # npm run code runs all tests; the build needs npm install
with ThreadPoolExecutor(4) as pool:
    for at, now in zip(quick, pool.map(printed, quick)):
        assert list(runs.values())[at]["output"] == now, f"lesson {at + 1} prints {now!r}"

# The calculations by hand in the lessons
gate = [81, F(219, 4), F(177, 4), F(137, 4)]
assert [int(x * INCH) for x in gate] == [5184, 3504, 2832, 2192] and F(45, 4) * INCH == 720
assert sum(int(x * INCH) + 8 for x in gate) + 2 * 728 == 15_200 <= 240 * INCH + 8 == 15_368
assert (39 * 2 + F(1, 8), 30 * 3 + F(2, 8), 39 + 60 + F(2, 8)) == (F(625, 8), F(361, 4), F(397, 4)) and 39 * 2 + 30 > 100
assert 128 * 2**15 * 8 == 33_554_432 == 32 * 2**20 and len(str(2**256)) == 78 and 32 + 1 + 64 == 97
assert 200_000 / 64 == 3_125 and 260 * 12 <= 3_125 and 2 * F(137, 4) + F(1, 8) == F(549, 8) < F(143, 2)
assert 2 * 39 + 4 * 30 == 198 and 40 + 4 + 5 == 49
assert len(full_patterns(SIX_GATES, 20_000)) == 84 and round_up(Columns(SIX_GATES, [p for p, _ in hand.cuts]).improve(float("inf")), SIX_GATES) == best.cost

# The rest
given("one leftover of 60 inches than three of 20", "an example")
given("A bar of 20 feet can be", "the bars of the owner")
given("Suppose the penalty is 15 and the detour to the customer takes 25 minutes", "an example")
given("A study of tariffs in the United States from 2017 estimated that nearly 5 million", "the study cited there")
given("charges more than 15 USD per kW", "the study cited there")

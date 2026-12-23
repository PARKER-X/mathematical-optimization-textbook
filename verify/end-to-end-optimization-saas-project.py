import json
import sys
from fractions import Fraction as F
from math import ceil, factorial
from pathlib import Path

import numpy as np
from scipy.optimize import linprog

from book import given, same, says

SERVICE = Path("../code/end-to-end-optimization-saas-project/opt_saas")
sys.path.append(str(SERVICE))
import every_order
import jobs
import worker
from apex import APEX
from order import Order

# The plan of the workshop
products = APEX["products"].values()
hours = APEX["available_hours"]
lp = linprog(
    [-p["profit"] for p in products],
    [[p["hours"][m] for p in products] for m in hours],
    list(hours.values()),
)
says("reads: # valves, # pumps, # USD profit", lp.x, -lp.fun)
needs = np.array([[p["hours"][m] for p in products] for m in hours])
says("a plan that needs # of # hours", needs[0] @ [60, 0], hours["machining"])
fewest_hours = 41 * APEX["products"]["pump"]["hours"]["assembly"]
assert fewest_hours > hours["assembly"]
says("wants # pumps from # hours", 41, hours["assembly"])

# The files
files = ["order", "apex", "jobs", "web", "worker", "solve", "check"]
assert 370 < sum(len((SERVICE / f"{name}.py").read_text("utf-8").splitlines()) for name in files) < 400
given("fewer than 400 lines", "the length of the seven files, checked above")
given("40 workshops", "a made-up number of customers")
says("The order in it is made up: # products", 150)
given("The solver gets 2 seconds", "the time limit in in_the_request.py")
given("still running after 2 seconds", "the time limit in in_the_request.py; its output says that the plan is the best so far")
says("The same model with # products", 150)
limits = Order.model_json_schema()["properties"]
says("at most # products and # machines", limits["products"]["maxProperties"], limits["available_hours"]["maxProperties"])

# Facts from the sources
given("40 threads by default", "the documentation of Starlette")
given("nothing for 60 seconds", "the documentation of nginx")
given("The status 202", "a status of HTTP")
given("the reply is 503", "a status of HTTP")
given("try again in 5 seconds", "Retry-After in web.py")
given("answers 202", "a status of HTTP")
given("at most 0.01%", "the documentation of HiGHS, mip_rel_gap")
given("an essay from 2015", "the year of the essay")
given("PostgreSQL 18.4", "the version we tried")
given('"error 137"', "an exit code, as an example of what not to show")

# Four orders and four processes
solve, patience, processes, orders = 90, 60, 4, 4
given("8:00:00", "the time in the example")
says("each solve takes # seconds. After # seconds", solve, patience)
given("until second 90, so the server", "the end of the solves")
says("# × # = # seconds and delivered nothing", orders, solve, orders * solve)
given("at second 5. All", "chosen for the example")
says("busy until second #, so the page would have to wait # seconds. It is cut off after #", solve, solve - 5, patience)
says("again at second #. These orders start at second # and end at second #. That is # seconds", patience, solve, 2 * solve, 2 * solve - patience)
assert 2 * solve - patience > patience and 2 * solve == 3 * 60

# The claim
L, beat = jobs.LEASE, F(jobs.LEASE, 3)
says("busy for # seconds, and the only sign", 25)
says("a short message every # seconds", beat)
says("holds for # seconds and can be renewed. A worker that is alive renews it every # seconds. One that has died does not, and after # seconds", L, beat, L)
says("the worker wakes up every # seconds", beat)
says("We chose # seconds, renewed every #", L, beat)
says("With $L = #$ and $\\beta = #$, a job is free again between # and # seconds after the death of its worker, # on average. A pause of up to # seconds", L, beat, L - beat, L, L - beat / 2, L - beat)
rest = L - np.linspace(0, float(beat), 100001)
same(float(rest.mean()), L - beat / 2)
says("with # busy workers it is # short statements per second", 100, 100 / beat)
says("With $L = #\\beta$", L / beat)
given("a clock is 40 seconds ahead", "an example beyond the length of a claim")
assert worker.GRACE + 30 == 40


class Clock:
    """A job whose first worker claims it at second 1, renews every 10 seconds and stops at `stops`."""

    def __init__(self, stops, solve=25):
        table = jobs.Jobs(":memory:")
        id = table.submit("apex", "monday", {}, now=0)["id"]
        first = table.claim(now=1)
        renewed = 1
        while renewed + beat < min(stops, 1 + solve):
            renewed += beat
            assert table.renew(id, first["attempt"], now=float(renewed))
        self.until = renewed + L
        self.next = next(t for t in range(int(stops) + 1, 200) if table.claim(now=t))
        self.done = self.next + solve
        self.renewed = renewed


dies = Clock(stops=15)
says("dies at second #, having renewed at second #. The claim holds until second #, and the next worker who asks gets the job at second #. The plan is there at second #, while an undisturbed job takes until second #", 15, dies.renewed, dies.until, dies.next, dies.done, 1 + 25)
frozen = Clock(stops=5)
given("Second 1.* Worker A", "when the first worker asks")
says("the claim holds until second #", frozen.until)
given("Second 5.* The machine", "chosen for the example")
says("*Second #.* Worker B asks", frozen.next)
says("*Second #.* B finishes", frozen.done)
given("Second 64.* A wakes", "chosen for the example")
says("had finished at second #, just after", frozen.next + 1)

# Attempts and orders of events
assert jobs.ATTEMPTS == 3
says("marks it as failed if this was attempt #", jobs.ATTEMPTS)
says("it cannot pass #", jobs.ATTEMPTS)
says("there are few situations: #", int(every_order.explore(jobs.Jobs).split()[0]))

# Workers
rate, minutes = 120, F(3, 2)
load = rate * minutes / 60
says("send # orders an hour at random moments, and a solve takes # seconds", rate, minutes * 60)
says("a = # \\times \\frac{#}{#} = #", rate, 90, 3600, load)


def erlang_c(servers):
    """The chance of waiting, from the balance of a line that is cut off far away."""
    p = [F(1)]
    for n in range(1, servers + 200):
        p.append(p[-1] * load / min(n, servers))
    return float(sum(p[servers:]) / sum(p))


for servers in (4, 5, 6):
    top = load**servers / factorial(servers) * servers / (servers - load)
    must_wait = float(top / (sum(load**n / factorial(n) for n in range(servers)) + top))
    same(must_wait, erlang_c(servers))
    wait = must_wait * float(minutes * 60) / float(servers - load)
    says(f"| # | {round(100 * load / servers)}% |", servers)
    says(f"| {servers} | #% | #% | # s |", 100 * load / servers, round(100 * must_wait), round(wait))
    if servers == 5:
        says("nobody notices the last # seconds", round(wait) - 3)
given("Monday at eight.* Now 40 workshops", "the customers of the first page")
work = 40 * 90
says("# × # = # seconds of work. Five workers need at least # / # = # seconds, which is # minutes", 40, 90, work, work, 5, work / 5, F(work, 300))
says("a plan after # minutes, that takes at least # / # = # workers", 5, work, 300, ceil(work / 300))
says("needs # workers on most mornings and more than # on Mondays", 5, 12)
given("start ten more at 7:55 and stop them at 8:30", "times around the rush")

# Availability
one = F(999, 1000)
year = 365 * 24
says("#% of the time, which allows # hours of failure", 100 * one, (1 - one) * year)
says("$0.999^2 = #\\%$ of the time, and # hours", 100 * one**2, (1 - one**2) * year)
says("$0.999^3 = #\\%$ and # hours", 100 * one**3, (1 - one**3) * year)
given("0.999^2", "the availability above")
given("0.999^3", "the availability above")

# The trial on PostgreSQL
given("with 600 jobs and eight workers", "the size of the trial")
given("there were 600 claims", "measured on PostgreSQL 18.4 with the statement shown")
given("596 of the 600 jobs were claimed more than once", "measured on PostgreSQL 18.4 without the line")

# The browser
time, pause, asked = 0, 1, []
while time < 90:
    time += pause
    asked.append(time)
    pause = min(2 * pause, 10)
says("The pauses are #, #, # and # seconds, and then always #", 1, 2, 4, 8, 10)
says("takes # seconds, the browser asks at seconds #, #, #, #, # and so on until #", 90, asked[:5], asked[-1])
says("That makes # questions, where a question every second would make #", len(asked), 90)
says("up to # seconds late", 10)

given("a plan that is 1% too cheap", "an example")
given("week 12 of Apex", "an example")
given('about 4 minutes"', "an example")

given("works at second 0", "the moment of the click")
given("finishes attempt 2. The first", "the attempts in the output of jobs.py")
given("to finish attempt 1, and", "the attempts in the output of jobs.py")
given("This is attempt 1, and the claim", "the first claim")
given("gets it as attempt 2", "the second claim")
given("speaks for attempt 1, and the job is done with attempt 2", "the two claims")
given("once attempt $k+1$", "algebra")
given("at least $k+1$", "algebra")
given("between 0 and $\\beta$", "algebra")
given("is $\\beta/2$", "algebra, checked with numbers above")
given("\\frac{\\beta}{2}", "algebra, checked with numbers above")
given("Each solve takes 90 seconds, so nobody", "the average solve")
given("--workers 2", "a setting")

from fractions import Fraction as F
from math import exp, factorial

import numpy as np
from scipy.linalg import expm
from scipy.stats import expon, poisson

from book import given, same, says


class Queue:
    """The long run, from the balance of every state solved as linear equations. Rates per hour."""

    def __init__(self, arrivals, service, servers, room=None, gives_up=0, states=400):
        size = room + 1 if room else states
        n = np.arange(size)
        self.leaving = np.minimum(n, servers) * service + np.maximum(n - servers, 0) * gives_up
        self.rates = np.diag(np.full(size - 1, float(arrivals)), 1) + np.diag(self.leaving[1:].astype(float), -1)
        self.rates -= np.diag(self.rates.sum(axis=1))
        system = self.rates.T.copy()
        system[0] = 1
        self.p = np.linalg.solve(system, np.eye(size)[0])
        self.lost = float(self.p[-1]) if room else 0.0
        self.admitted = arrivals * (1 - self.lost)
        self.L = float(self.p @ n)
        self.Lq = float(self.p @ np.maximum(n - servers, 0))
        self.busy = float(self.p @ np.minimum(n, servers))
        self.must_wait = float(self.p[servers:].sum())
        self.W, self.Wq = self.L / self.admitted, self.Lq / self.admitted
        self.gave_up = gives_up * self.Lq / self.admitted
        self.slack = servers * service - arrivals

    def longer(self, hours):
        return self.must_wait * exp(-self.slack * hours)


def erlang_b(c, a):
    b = F(1)
    for n in range(1, c + 1):
        b = a * b / (n + a * b)
    same(b, F(a) ** c / factorial(c) / sum(F(a) ** n / factorial(n) for n in range(c + 1)))
    return b


def erlang_c(c, a):
    b = erlang_b(c, F(a))
    return b / (1 - F(a) / c * (1 - b))


# --- The triage desk
come, visit, can = 18, 3, F(60, 3)
desk = Queue(come, 20, 1)
stay = F(1, 20 - 18)
wait = stay - F(1, 20)
says("a nurse who is busy #% of the time has", 90)
says("That takes # minutes on average. In an hour # patients come in on average. So the nurse has # × # = # minutes of work in every hour, and # minutes to spare",
     visit, come, come, visit, come * visit, 60 - come * visit)
says("The nurse can treat # patients an hour and only # come", can, come)
says("The average wait turns out to be # minutes. On average there are # patients at the desk", wait * 60, F(9, 10) / F(1, 10))
same([float(wait), 9], [desk.Wq, desk.L])
says("the nurse is idle for # minutes of every hour", 60 - come * visit)
gap = F(3600, 18)
says("a patient came every # minutes and # seconds, and each took exactly # minutes", gap // 60, gap % 60, visit)
says("rest for # seconds after each one", gap - 180)
says("With # patients at the desk, the nurse finishes # in an hour while # more arrive, so the line gets shorter by # an hour. At that pace it takes # hours",
     9, can, come, can - come, F(9, 2))
says("It does not yet explain the # minutes", wait * 60)

# --- Random times
says("here # per hour. Arrivals like these", come)
says("here # per hour, since a visit of # minutes fits # times into an hour", can, visit, can)
given("each piece has the chance $1 - ", "a formula without data")
given("(1 -", "a formula without data")
says(r"an average visit takes $1/\mu = #$ of an hour, which is the # minutes we wanted", F(1, 20), visit)
over = [100 * float(expon.sf(t, scale=3)) for t in (3, 6, 9)]
says("#% of them last more than # minutes, #% more than # minutes and #% more than # minutes", *(round(x) if i % 2 == 0 else x for i, x in enumerate([over[0], 3, over[1], 6, over[2], 9])))
says("an average of # of an hour, # minutes and # seconds, and in #% of the cases the next patient comes within a minute", F(1, 18), 3, 20, round(100 * (1 - exp(-18 / 60))))
says("if it has run for # minutes", 5)
says("A visit that has gone on for # minutes", 5)

# --- Little's law on five patients
arrives, takes = [0, 1, 4, 12, 14], [4, 3, 5, 2, 4]
starts, leaves, free = [], [], 0
for a, t in zip(arrives, takes):
    starts.append(max(a, free))
    free = starts[-1] + t
    leaves.append(free)
stays = [b - a for a, b in zip(arrives, leaves)]
total = sum(stays)
says("Take a quiet # minutes at the desk. Five patients come at minutes #, #, #, # and #. Their visits take #, #, #, # and # minutes", 20, arrives, takes)
says("arrives at minute #, waits until the first one leaves at minute #, and leaves at minute #. The third arrives at #, waits until # and leaves at #",
     arrives[1], leaves[0], leaves[1], arrives[2], starts[2], leaves[2])
says("| # | # | # | # | # |", [[k + 1, arrives[k], starts[k], leaves[k], stays[k]] for k in range(5)])
says("Together the stays are # + # + # + # + # = # minutes, so the average stay is # / # = # minutes", stays, total, total, 5, F(total, 5))
cuts = sorted({0, 20, *arrives, *leaves})
runs = []
for a, b in zip(cuts, cuts[1:]):
    here = sum(x <= a and y >= b for x, y in zip(arrives, leaves))
    if runs and runs[-1][2] == here:
        runs[-1][1] = b
    else:
        runs.append([a, b, here])
says("| # to # | # | # | # |", [[x, y, y - x, k, (y - x) * k] for x, y, k in runs])
minutes = [(b - a) * k for a, b, k in runs]
says("the sum is # + # + # = # patient-minutes. Over the # minutes, # / # = # patients", minutes[:3], sum(minutes), 20, sum(minutes), 20, F(sum(minutes), 20))
same(sum(minutes), total)
says("at a rate of # / # = # per minute and stayed for # minutes, and # × # = #.", 5, 20, F(5, 20), F(total, 5), F(5, 20), F(total, 5), F(total, 20))
for words in ("from time 0 to time", "adds 1 to $N(t)$", r"\int_0^T", r"$\lambda > 0$", "$W_n/n$ approaches 0", r"$\varepsilon > 0$", r"t/(1+\varepsilon)", r"\lambda W/(1+\varepsilon)"):
    given(words, "part of a definition or a proof, no data")
given("in 1961", "the year of the publication cited")
given("in the 1970s", "Little (2011) dates the proofs to 1972 and 1974")
says("At the clinic # = # × #, so the stay is half an hour", 9, come, stay)
says("Our nurse has the load # = # erlang", F(18, 20), F(9, 10))

# --- M/M/1
says("how often there are #, #, #, … patients at the desk", 0, 1, 2)
says("goes from # up to #, and how often it drops from # to #", 3, 4, 4, 3)
says("While # are present, new ones arrive", 3)
says("So the step from # to # happens $\\lambda p_3$", 3, 4)
says("While # are present, the nurse is busy", 4)
says("So the step from # to # happens $\\mu p_4$", 4, 3)
given("Nothing was special about 3.", "the level chosen above")
for words in (r"$p_0(1 + \rho + \rho^2 + \dots) = 1$", r"$\rho < 1$", r"$1/(1-\rho)$", r"$p_0 = 1 - \rho$", r"p_n = (1-\rho)\rho^n.", r"$\rho = 1$", r"\frac{\rho}{1-\rho}", r"\frac{1}{\mu - \lambda}",
              r"\frac{\lambda}{\mu} < 1", r"\frac{1}{\mu}", r"$1/\mu$", r"$1/\mu = 1/20$", r"1 - \frac{\mu t}{n}", "from $n$ up to $n+1$", "from $n+1$ down to $n$",
              r"with chance $2\mu h$", r"\dfrac{1}{1-\rho}", r"$1/(\mu - \lambda)$"):
    given(words, "a formula without data")
says("the nurse is idle for #% of the time", 10)
says("A moment with # patients present counts once among the moments with at least #, once among those with at least #, and once among those with at least #", 3, 1, 2, 3)
given("over $n = 1, 2, 3, \\dots$", "the numbers in a sum")
says("At the clinic $L = #/# = #$ patients. The stay is 1/(# − #) = # hours, or # minutes. Of these, # minutes are the visit, and # are the wait",
     F(9, 10), F(1, 10), 9, can, come, stay, stay * 60, visit, wait * 60)
given("M/M/1", "the name of a queue")
given("The stay is 1/(20 − 18)", "one divided by the difference, which is worked out")
table = []
for rate in (10, 15, 16, 18, 19):
    rho = F(rate, 20)
    table += [rate, 100 * rho, rho / (1 - rho), F(60, 20 - rate)]
    same(float(rho / (1 - rho)), Queue(rate, 20, 1).L)
says("| # | #% | # | # |", table)
says("from # to #, adds half an hour", 18, 19)
says("between # and # adds # minutes", 15, 16, F(60, 4) - F(60, 5))

# --- Arrivals and the tail
says("takes # minutes. A new job arrives exactly every hour, on the hour. A clock on the wall reports that the machine is busy #% of the time", 59, round(F(5900, 60)))
says("An average of # minutes does not tell", 27)
says(r"to find somebody at the desk is $\rho = #$", F(9, 10))
given("ahead is 1 with probability $1-\\rho$, 2 with probability $(1-\\rho)\\rho$", "a formula without data")
given("last one ahead of our patient is $1-\\rho$", "a formula without data")
given("with chance $1-\\rho$", "a formula without data")
given(r"$\mu(1-\rho)h", "a formula without data")
says("Of all patients, #% wait for more than a quarter of an hour, #% for more than half an hour, and #% for more than an hour", [round(100 * desk.longer(t)) for t in (0.25, 0.5, 1)])
# The same tail, from the number of visits that must end first
found = [sum(desk.p[n] * poisson.cdf(n - 1, 20 * t) for n in range(1, 400)) for t in (0.25, 0.5, 1)]
same([float(x) for x in found], [desk.longer(t) for t in (0.25, 0.5, 1)])

# --- The general rule and Erlang's formulas
for words in ("$p_0 + p_1 + \\dots = 1$", "Their sum must be 1", "but 0 when full"):
    given(words, "a formula without data")
given("from 1908. In 1909", "years in the cited biography")
given("in 1917", "the year in the cited biography")
given(r"\frac{1}{1-\rho}", "a formula without data")
given(r"for $\rho < 1$ this is $p_c/(1-\rho)$", "a formula without data")
given(r"for the fraction $(1-\rho)\rho^k$", "a formula without data")
given(r"Its average is $\rho/(1-\rho)$", "a formula without data")
given(r"\frac{a}{c} < 1", "a formula without data")
two = Queue(18, 20, 2)
a = F(9, 10)
last = a**2 / 2
says(r"For two nurses $a = #$ and $\rho = #$. The two terms before the last are # and #. The last one is $#/# = #$. So $C = #/# = #$, and $W_q = #/(#-#)$ hours. That is # seconds",
     a, a / 2, 1, a, last, 1 - a / 2, last / (1 - a / 2), last / (1 - a / 2), 1 + a + last / (1 - a / 2), erlang_c(2, a), erlang_c(2, a), 40, 18, round(two.Wq * 3600))
same(float(erlang_c(2, a)), two.must_wait)
says("A wait of # minutes becomes # seconds. The clinic doubled the staff, and the wait became # times shorter. The spare capacity went from # patients an hour to #",
     27, round(two.Wq * 3600), round(float(wait) / two.Wq), 2, 40 - 18)
half, fast = Queue(9, 20, 1), Queue(18, 40, 1)
says("All of them handle # patients an hour", 40)
says("half of the patients | # min | # min |", half.Wq * 60, half.W * 60)
says("share one line | # min | # min |", two.Wq * 60, two.W * 60)
says("twice as fast | # min | # min |", fast.Wq * 60, fast.W * 60)
says("the visit itself takes # minutes instead of #", F(3, 2), 3)

# --- Doctors
a = F(18, 5)
terms = [a**n / factorial(n) for n in range(5)]
four = Queue(18, 5, 4)
C = erlang_c(4, a)
same(float(C), four.must_wait)
says(r"The same # patients an hour go on to a doctor. A consultation takes # minutes on average, so $\mu = #$ per hour and $a = #/# = #$. At least four doctors are needed, since three can handle only # patients an hour. With $c = #$ the utilization is #/# = #",
     18, 12, 5, 18, 5, a, 15, 4, a, 4, a / 4)
says("| $n$ | $a^n/n!$ | | ---: | ---: |" + " | # | # |" * 5, [[n, terms[n]] for n in range(5)])
says(r"The first four terms add up to #. The last one counts $1/(1-#) = #$ times, which gives #. So $C = #/# = #$", sum(terms[:4]), a / 4, 10, terms[4] * 10, terms[4] * 10, sum(terms[:4]) + terms[4] * 10, C)
given("counts $1/(1-0.9)", "one divided by one minus the utilization, which is worked out")
Lq = C * 9
says(r"$L_q = # \times #/# = #$ patients, and $W_q = #/#$ hours, which is # minutes", C, F(9, 10), F(1, 10), Lq, Lq, 18, Lq / 18 * 60)
says("By the other formula, $W_q = #/(#-#)$ hours. That is again # minutes", C, 20, 18, C / 2 * 60)
same(float(Lq), four.Lq)
says("are both busy #% of the time. At the nurse, the wait is # minutes, nine times as long as a visit. With the doctors it is # minutes", 90, 27, four.Wq * 60)
same(27, 9 * 3)
assert four.Wq * 60 < 24

# --- Limited room
given("It now has $K + 1$ terms", "the states 0 to K")
weights = [F(9, 10) ** n for n in range(4)]
s = sum(weights)
three = Queue(18, 20, 1, room=3)
says("Again # patients come per hour and the nurse can see #. There is one place with the nurse and there are two chairs, so $K = #$", 18, 20, 3)
says("The weights are #, #, # and #, and their sum is #. So the desk is full for the fraction $p_3 = #/# = #$ of the time. By PASTA, #% of the patients", weights, s, weights[3], s, weights[3] / s, 100 * weights[3] / s)
L = sum(n * w for n, w in enumerate(weights)) / s
says(r"$L = (# \times # + # \times # + # \times #)/# = #$ patients", 1, weights[1], 2, weights[2], 3, weights[3], s, L)
inside = 18 * (1 - weights[3] / s)
says("these are # × (1 − #) = # an hour. So $W = #/#$ hours, which is # minutes", 18, weights[3] / s, inside, L, inside, L / inside * 60)
given("(1 − 0.212)", "one minus the fraction turned away, which is worked out")
same([float(L), float(weights[3] / s)], [three.L, three.lost])
five, ten = Queue(18, 20, 1, room=5), Queue(18, 20, 1, room=10)
says("A stay of # minutes looks much better than #.", three.W * 60, 30)
assert round(1 / three.lost) == 5
says("With five places #% are turned away and the stay is # minutes, and with ten places it is #% and # minutes", five.lost * 100, five.W * 60, ten.lost * 100, ten.W * 60)
assert all(Queue(40, 20, 1, room=k).lost >= 0.5 for k in range(1, 40))

# --- Beds
says(r"they stay for # hours on average, so $a = # \times # = #$ beds", F(5, 2), 2, F(5, 2), 5)
says("For # beds the powers", 200)
try:
    200.0**200 / factorial(200)
    raise AssertionError("this should be too large")
except OverflowError:
    pass
for words in ("$B(0, a) = 1$", "B(c-1, a)"):
    given(words, "a formula without data")
given("(c-1)!", "a formula without data")
says("For $a = #$ the first steps are $B(#, #) = # = #$, then $B(#, #) = #$", 5, 1, 5, F(5, 6), F(5, 6), 2, 5, erlang_b(2, F(5)))
says("| Beds | Turned away | | ---: | ---: |" + " | # | #% |" * 6, [[c, 100 * erlang_b(c, F(5))] for c in range(5, 11)])
for c in range(5, 11):
    same(float(erlang_b(c, F(5))), Queue(2, 0.4, c, room=c).lost)
assert erlang_b(5, F(5)) > F(1, 4)
given(r"{1 - \rho\,(1 - B(c, a))}", "a formula without data")
same(float(erlang_c(4, a)), four.must_wait)
says("stays exactly # hours loses the same", F(5, 2))
given("in 1957", "the year in the cited abstract")

# --- The phone line
line = Queue(60, 15, 4, gives_up=12, states=300)
says(r"In the busy hour # people call, and a call takes # minutes on average, so $\mu = #$ per hour and $a = #$", 60, 4, 15, 4)
says("With $c = #$ the utilization would be #, and", 4, 1)
says(r"has patience for # minutes on average, and gives up at the rate $\theta = #$ per hour", 5, 12)
says("With $n$ callers, $n - #$ of them wait", 4)
says(r"$#\mu + \theta$, then $#\mu + 2\theta$", 4, 4)
given(r"4\mu + 2\theta", "four agents and two who wait")
w = [F(1)]
for n in range(1, 60):
    w.append(w[-1] * 60 / (min(n, 4) * 15 + max(n - 4, 0) * 12))
says("each weight is the one before times $4/n$: #, #, #, # and #. With five callers the departure rate is # + # = #, so the next weight is # × # = #", w[:5], 60, 12, 72, w[4], F(60, 72), w[5])
given("times $4/n$", "the offered load divided by the number present")
says("Then the factors are #, #, # and so on", F(60, 84), F(60, 96), F(60, 108))
says("Adding up the weights gives #, and the average number waiting is $L_q = #$", sum(w), sum((n - 4) * x for n, x in enumerate(w) if n > 4) / sum(w))
same(float(sum((n - 4) * x for n, x in enumerate(w) if n > 4) / sum(w)), line.Lq)
lost = 12 * line.Lq
says(r"leaves at the rate # per hour, so callers give up at the rate $\theta L_q = # \times # = #$ per hour. That is #% of the #", 12, 12, line.Lq, lost, 100 * line.gave_up, 60)
says("is #/# hours, which is # seconds", line.Lq, 60, round(line.Wq * 3600))
says("The agents answer # − # = # calls an hour, which take #/# = # agents on average. They are busy #% of the time and not #%", 60, lost, 60 - lost, 60 - lost, 15, line.busy, round(100 * line.busy / 4), 100)
same((60 - lost) / 15, line.busy)
patient, more = Queue(60, 15, 5), Queue(60, 15, 5, gives_up=12, states=300)
says("an average wait of # minutes. Erlang A says # seconds, with #% of the callers lost", patient.Wq * 60, round(more.Wq * 3600), 100 * more.gave_up)
published, impatient = Queue(48 * 60, 60, 50, states=800), Queue(48 * 60, 60, 50, gives_up=30)
says("A published example has # calls a minute, calls of # minute, an average patience of # minutes and # agents", 48, 1, 2, 50)
says("Erlang C gives an average wait of # seconds. Erlang A gives # seconds, although only #% of the callers", published.Wq * 3600, impatient.Wq * 3600, 100 * impatient.gave_up)
same([float(x) for x in Queue(60, 15, 4, gives_up=15, states=80).p], [float(poisson.pmf(n, 4)) for n in range(80)])

# --- Staffing
says("such as \"at most #% of the patients wait for more than # minutes\"", 10, 15)
doctors = {c: Queue(18, 5, c) for c in range(4, 13)}
says("four doctors miss it by far, with #%, and five doctors reach it, with #%", 100 * doctors[4].longer(0.25), 100 * doctors[5].longer(0.25))
says("Let a doctor cost # USD an hour, and let an hour of a patient's waiting be worth # USD", 120, 60)
says("In every hour # patients come", 18)
cost = {c: 120 * c + 60 * q.Lq for c, q in doctors.items()}
rows = []
for c in range(4, 8):
    q = doctors[c]
    rows += [c, round(100 * 3.6 / c), q.Wq * 60, 120 * c, round(60 * q.Lq), round(cost[c])]
says("| # | #% | # min | # | # | # |", rows)
assert min(cost, key=cost.get) == 5
says("They are idle for #% of the time", 28)
first, second = doctors[4].Lq - doctors[5].Lq, doctors[5].Lq - doctors[6].Lq
says("Is an hour of a patient's time worth # USD", 60)
says("The fifth doctor costs # USD and shortens the line by # − # = # patients", 120, doctors[4].Lq, doctors[5].Lq, first)
says("worth more than #/# = # USD", 120, first, round(120 / first))
says("by only # more, which is worth it only above # USD. For every value between # and # USD", second, round(120 / second), round(120 / first), round(120 / second))
for h in (21, 60, 157):
    assert min(doctors, key=lambda c: 120 * c + h * doctors[c].Lq) == 5
says("for the whole day of # hours", 12)
says("In # busy hours # patients come per hour, and in the other # hours #. That is # × # + # × # = # patients in # hours, and # = # per hour",
     4, 28, 8, 13, 4, 28, 8, 13, 216, 12, F(216, 12), 18)
says("the five doctors can see # patients an hour, and # come. Even if no doctor ever pauses, the line grows by # patients every hour, so after four hours at least # patients more", 25, 28, 3, 12)
says("The formula with # patients an hour promised # minutes", 18, doctors[5].Wq * 60)
says("the load is # = #, and five doctors", F(13, 5), F(13, 5))
best = {}
for rate in (28, 13):
    options = {c: Queue(rate, 5, c) for c in range(rate // 5 + 1, 13)}
    best[rate] = min(options, key=lambda c: 120 * c + 60 * options[c].Lq)
says("the cheapest numbers are # doctors in the busy hours, with an average wait of # minutes, and # in the quiet ones, with # minutes", best[28], Queue(28, 5, best[28]).Wq * 60, best[13], Queue(13, 5, best[13]).Wq * 60)
says("Before, # × # = # doctor-hours. Now, # × # + # × # = # doctor-hours", 5, 12, 60, 7, 4, 4, 8, 60)
given("In the 39 weeks after", "the abstract of Green and others (2006)")
given("6.3% more patients came and there were 3.1% more provider hours", "the abstract of Green and others (2006)")
given("fell by 22.9%", "the abstract of Green and others (2006)")

# --- Code and the first day
says("It starts with the weight # for", 1)
says("A single run is # hours of the triage desk. With one nurse, the averages of such runs lie between # and # minutes, around the true value of #", 1000, 20, 50, 27)
output = open("../code/queues-you-can-solve-exactly/run_a_queue.py.out", encoding="utf-8").read()
low, high = (float(x) for x in output.split("average of a run: ")[1].split("\n")[0].split(" and "))
assert round(low) == 20 and round(high) == 50
says("an average wait of # minutes last month and # this month", 35, 22)
given("$p(t) = p(0)e^{Qt}$", "a formula without data")


def expected_wait(rate, hours, states=400, step=0.05):
    """The mean wait of a patient who arrives at each moment, if the desk opens empty."""
    move = expm(Queue(rate, 20, 1, states=states).rates * step)
    now, result = np.eye(states)[0], []
    for _ in range(round(hours / step) + 1):
        result.append(float(now @ np.arange(states)) * 3)
        now = now @ move
    return np.array(result)


day = expected_wait(18, 48)
says("After # hours the expected wait is # minutes, and it takes two days without a break to come close to # minutes. Averaged over an eight-hour day it is # minutes",
     8, float(day[160]), 27, float(np.trapezoid(day[:161]) / 160))
assert 26.5 < day[-1] < 27
calm = expected_wait(14, 8)
says("For a desk with #% utilization", 70)
assert np.trapezoid(calm) / 160 > 0.9 * 7
given("is to 1, the less", "the limit of the utilization")

# --- Practice
# Mean wait of those who hang up: patience is exponential, and the wait they are spared is that of a caller with endless patience
step, states = 0.0002, 60
ahead = np.zeros((states, states))
for k in range(states):  # k others wait in front, and they may hang up too
    ahead[k, k] = -(60 + 12 * k)
    if k:
        ahead[k, k - 1] = 60 + 12 * k
move, still = expm(ahead * step), line.p[4 : 4 + states].copy()
time, hang = np.arange(5000) * step, []
for t in time:
    hang.append(12 * exp(-12 * t) * float(still.sum()))
    still = still @ move
hang = np.array(hang)
same(round(float(np.trapezoid(hang, time)), 4), round(line.gave_up, 4))
says("have waited for only # minutes on average, although the average patience is #", 60 * float(np.trapezoid(hang * time, time) / np.trapezoid(hang, time)), 5)
says("In one hour this is # / # = # per hour, the correct value", lost, line.Lq, round(lost / line.Lq))
says("A visit of # minutes is the rate #.", 12, 5)
says("average utilization near #%.* Just below it, the waits are enormous. At #% there", 100, 100)

# --- Product and whiteboard
says("One doctor can see about # patients an hour", 5)
says("With # doctors, about half of your patients wait for more than # minutes. With # doctors, it is # in #. A fifth doctor is worth the cost if an hour of a patient's time is worth more than # USD",
     4, 15, 5, 1, round(1 / doctors[5].longer(0.25)), round(120 / first))
says("# patients an hour are more than # doctors can see. The line will grow by # patients every hour or more. You need at least #.", 28, 5, 3, 6)
says("a load of exactly $c$, and # agents", 500)
says("If I can serve # an hour and # come, the difference is # per hour, and the stay is half an hour, although each visit takes # minutes", 20, 18, 2, 3)
says("circles for #, #, # and # people", 0, 1, 2, 3)
says("You see # requests in a system on average, and # are finished per second. How long does one take?* # = # seconds. If the dashboard says # milliseconds", 40, 200, F(40, 200), F(1, 5), 50)
given("from n to n + 1", "a formula without data")
says("From #% to #% utilization it doubles", 90, 95)
same(F(1, 20 - 19), 2 * stay)

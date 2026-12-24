from math import ceil, log

import numpy as np

from book import given, same, says

lines = lambda name: open(f"../code/markov-chains-queuing-and-mdps/{name}.py.out", encoding="utf-8").read().splitlines()[1:]
chain, funnel, arrivals, decide, learn = map(lines, ("chain", "funnel", "arrivals", "decide", "learn"))

# Customers
P = np.array([[0.5, 0.4, 0.1], [0, 0.8, 0.2], [0.2, 0.3, 0.5]])


def long_run(P):
    n = len(P)
    return np.linalg.lstsq(np.vstack([P.T - np.eye(n), np.ones(n)]), [0] * n + [1], rcond=None)[0]


pi = long_run(P)
given("An online service has 1,000 new", "the example"), says("| trial | # | # | # |", *P[0]), says("| paying | # | # | # |", *P[1]), says("| at risk | # | # | # |", *P[2])
says("next month with the chance #, pays with #, and is at risk with #. Each row adds up to #", *P[0], 1), same(P.sum(axis=1), [1] * 3)
says("All # start on trial. After one month, there are # on trial, # paying and # at risk", 1000, *(1000 * P[0]))
says("half of the #, and # of the #. That is $# + # = #$", 500, 0.2, 100, 250, 20, 1000 * (P @ P)[0, 0])
says("#% trial, #% paying and #% at risk", *(round(100 * p, 1) for p in pi)), given("A thousand paying", "the example")
assert abs(np.linalg.matrix_power(P, 10) - pi).max() < 5e-4
says("half of them stay, and # of those at risk", 0.2), says(r"\pi_T = #\, \pi_T + #\, \pi_R \quad\Rightarrow\quad \pi_R = #\, \pi_T", 0.5, 0.2, 0.5 / 0.2), says("*Paying:* # of them stay", 0.8)
says(r"\pi_P &= #\, \pi_T + #\, \pi_P + #\, \pi_R \\ #\, \pi_P &= #\, \pi_T + #\, \pi_T = #\, \pi_T \\ \pi_P &= #\, \pi_T", 0.4, 0.8, 0.3, 0.2, 0.4, 0.3 * 2.5, 1.15, 1.15 / 0.2)
says(r"$(# + # + #)\, \pi_T = #\, \pi_T = #$. So $\pi_T = #$, $\pi_P = #$ and $\pi_R = #$", 1, 5.75, 2.5, 9.25, 1, *pi.round(3))
two = (P @ P)[:, 1].min()
says("with a chance of at least #. So both of them are there at once with a chance of at least $#^2 = #$", round(two, 2), 0.47, round(two**2, 2)), says("fail to meet with a chance of at most #", round(1 - 0.22, 2)), says("$#^{12} = #$, and this", 0.78, round(0.78**12, 2)), given("after $n + 1$", "a formula")

# The funnel
Q, R = np.array([[0.4, 0.3], [0.1, 0.6]]), np.array([[0.2, 0.1], [0.25, 0.05]])
N = np.linalg.inv(np.eye(2) - Q)
B, t = N @ R, N.sum(axis=1)
says("| new | # | # | # | # |", *Q[0], *R[0]), says("| trying | # | # | # | # |", *Q[1], *R[1])
says(r"b_N &= # + #\, b_N + #\, b_T \\ b_T &= # + #\, b_N + #\, b_T", 0.2, *Q[0], 0.25, *Q[1])
given(r"b_T = 2\, b_N - \frac{2}{3}", "computed next"), same(2 * B[0, 0] - 2 / 3, B[1, 0])
says(r"$#\, b_T = # + #\, b_N$ gives $#\, b_N = #$. So $b_N = #$ and $b_T = #$", 0.4, 0.25, 0.1, 0.8 - 0.1, round(0.25 + 0.4 * 2 / 3, 4), *B[:, 0].round(3)), says("Each week counts #", 1)
says(r"t_N &= # + #\, t_N + #\, t_T \\ t_T &= # + #\, t_N + #\, t_T", 1, *Q[0], 1, *Q[1]), says("Both are $#$ weeks", round(t[0], 2)), same(t[0], t[1]), says("in a week is #, and $#/# = #$", 0.3, 1, 0.3, round(1 / 0.3, 2)), same(R.sum(axis=1), [0.3, 0.3])

better = [(N @ (R + np.array(change)))[0, 0] for change in ([[0.05, -0.05], [0, 0]], [[0, 0], [0.05, -0.05]])]
says("win # more of # users per week", 5, 100), says("#% against #%", *(round(100 * b, 1) for b in better)), says('spend # weeks as "new" and only # weeks as "trying"', *N[0].round(1))

# Calls
says("Cut an hour into # minutes. Suppose # calls", 60, 3), says("with a chance of $#/#$", 3, 60), says("always keep the average at #", 3), says("average gap is # minutes", 60 / 3)
assert arrivals[-2].startswith("average gap: 20.0") and arrivals[-1].startswith("after ten minutes: 19.9")

# The formula for the wait

given(r"W = \frac{R}{1 - \rho}", "a formula"), given("area $S^2/2$", "a formula"), given(r"\frac{\lambda E[S^2]}{2}", "a formula"), given(r"\frac{\lambda E[S^2]}{2 (1 - \rho)}", "a formula")
wait = lambda squares: 18 / 60 * squares * 2.5**2 / (2 * (1 - 18 / 60 * 2.5))
says("Take # calls an hour, and # minutes per call on average, so the server is busy for #%", 18, 2.5, 100 * 18 / 60 * 2.5), says("exactly # minutes: you wait for # minutes", 2.5, wait(1)), says("twice as large: # minutes", wait(2)), says("five times as large: # minutes", wait(5)), same(wait(5) / wait(1), 5)

# The machine
says("it earns #, #, #, # or # thousand USD. Each week it gets one step worse with a chance of #", 10, 9, 7, 4, 0, 0.3), says("costs # thousand USD and the week", 12), given("in 1957", "the source"), says("only # times as much as money now", 0.9), says("a chance of # each week that everything ends", 0.1), given("Start with $V = 0$", "a rule")
says(r"With $\gamma = #$, ten rounds shrink the error to $#^{10} = #\%$", 0.9, 0.9, round(100 * 0.9**10))
run = 0.7 * np.eye(5) + 0.3 * np.eye(5, k=1)
run[4, 4] = 1
fix = np.zeros((5, 5))
fix[:, 0] = 1
gain, moves = np.array([[10, 9, 7, 4, 0], [-12] * 5]), np.array([run, fix])
V, plans = np.zeros(5), []
for _ in range(300):
    worth = gain + 0.9 * moves @ V
    plans.append(tuple(worth.argmax(0)))
    V = worth.max(0)
says("the plan was right after # rounds", next(n + 1 for n in range(300) if len(set(plans[n:])) == 1)), same(plans[-1], (0, 0, 0, 1, 1))

# The cluster
g = 0.8
says("The discount is #", g)
C = {("healthy", "careful"): (6, 0.9, 0.1), ("healthy", "push"): (10, 0.7, 0.3), ("degraded", "careful"): (1, 0.8, 0.2), ("degraded", "push"): (4, 0.2, 0.8)}
for (state, choice), row in C.items():
    says(f"| {state} | {choice} | # | # | # |", *row)
worth = lambda state, choice, v: C[state, choice][0] + g * (C[state, choice][1] * v[0] + C[state, choice][2] * v[1])
v1 = (10, 4)
says("*Round #:* only the gain counts. Push in both states: # and #", 1, *v1)
v2 = tuple(max(worth(s, c, v1) for c in ("careful", "push")) for s in ("healthy", "degraded"))
says(r"*Round #, healthy:* careful gives $# + # \cdot (# + #) = #$. Push gives $# + # \cdot (# + #) = #$", 2, 6, g, 9, 0.4, worth("healthy", "careful", v1), 10, g, 7, 1.2, worth("healthy", "push", v1))
says(r"*Round #, degraded:* careful gives $# + # \cdot (# + #) = #$. Push gives $# + # \cdot (# + #) = #$. Still", 2, 1, g, 8, 0.8, worth("degraded", "careful", v1), 4, g, 2, 3.2, worth("degraded", "push", v1))
says(r"*Round #, degraded:* careful gives $# + # \cdot (# + #) = #$. Push gives only $#$", 3, 1, g, 0.8 * v2[0], 0.2 * v2[1], worth("degraded", "careful", v2), worth("degraded", "push", v2))
says(r"V_H &= # + #\, (#\, V_H + #\, V_D) \\ V_D &= # + #\, (#\, V_H + #\, V_D)", 10, g, 0.7, 0.3, 1, g, 0.8, 0.2)
exact = np.linalg.solve(np.eye(2) - g * np.array([[0.7, 0.3], [0.8, 0.2]]), [10, 1])
says("$V_H = #$ and $V_D = #$", *exact.round(2)), same(max(worth("healthy", c, exact) for c in ("careful", "push")), exact[0]), same(max(worth("degraded", c, exact) for c in ("careful", "push")), exact[1])

# Three ways
given(r"x(s,a) = 1, \quad x \ge 0", "a formula"), given("in 1960", "the source")
says("needs # rounds for exact", int(decide[4].split()[1].strip(":"))), same(sum(line.startswith("policy") for line in decide), 3)
says("in #% of all weeks", round(100 / (3 / 0.3 + 1), 1)), says("in at most #% of all weeks", 8)
last = decide[-1].replace("]", "").split("[")
bad_run, bad_fix = float(last[1].split()[3]), float(last[2].split()[3])
says("by a coin with a chance of $#/# = #\\%$", bad_fix, round(bad_run + bad_fix, 3), round(100 * bad_fix / (bad_run + bad_fix)))
assert learn[2].split()[2] == learn[4].split()[2] == "RRRFF" and learn[1].split()[2] != "RRRFF"
says("needed # weeks to find the plan. That is # years", 10000, round(10000 / 52))

# The average customer
says("A service has # new customers. In the first month #% leave", 1000, 11), says('the chance # to leave says: after a year, $#^{12} = #\\%$ are still there. That is # customers', 0.11, 0.89, round(100 * 0.89**12, 1), round(1000 * 0.89**12))
true = 500 * 0.98**12, 500 * 0.8**12
says("In truth, # are left", round(sum(true))), says("and #% leave each month. The other half only look around, and #% leave each month. On average that is #%", 2, 20, 11)
says(r"# \cdot #^{12} + # \cdot #^{12} = # + #", 500, 0.98, 500, 0.8, *map(round, true)), says("add up to #. The exact sum is #", sum(map(round, true)), round(sum(true)))

given("each row adds up to 1. Other", "a rule"), given("takes 40 months", "an example"), says("With # per week, a year", 0.9), same(0.9**52 < 0.005, True), given("with the sum 1", "a rule")

# Exercises
says("up tomorrow with a chance of #. If it is down, it is up tomorrow with #. What", 0.9, 0.6), says("and # becomes #?", 0.6, 0.8)
up = [long_run(np.array([[0.9, 0.1], [p, 1 - p]]))[0] for p in (0.6, 0.8)]
says(r"$#\, \pi_U = #\, \pi_D$. So $\pi_U = #\, \pi_D$, and with the sum #, $\pi_U = #/# = #\%$", 0.1, 0.6, 6, 1, 6, 7, round(100 * up[0], 1)), says(r"With #: $\pi_U = #\, \pi_D$, so $#/# = #\%$", 0.8, 8, 8, 9, round(100 * up[1], 1))
says("with a chance of #, is accepted with # and rejected with #", 0.6, 0.3, 0.1), says(r"$t = # + #\, t$, so $t = #/# = #$", 1, 0.6, 1, 0.4, 2.5), says(r"$b = # + #\, b$, so $b = #/# = #$", 0.3, 0.6, 0.3, 0.4, 0.75), says("# of # say yes", 3, 4)
win = P.copy()
win[2] = [0.2, 0.5, 0.3]
new = long_run(win)[1]
says("from # to #. The chance to stay at risk falls to #", 0.3, 0.5, 0.3), says("with # customers and # USD a month", 1000, 20), says(r"$\pi_R = #\, \pi_T$. *Paying:* $#\, \pi_P = #\, \pi_T + # \cdot #\, \pi_T = #\, \pi_T$, so $\pi_P = #\, \pi_T$", 2.5, 0.2, 0.4, 0.5, 2.5, 1.65, 8.25), says(r"$#\, \pi_T = #$. So $\pi_P = #/# = #\%$", 11.75, 1, 8.25, 11.75, round(100 * new, 1))
says("That is # customers instead of #, and # times # USD is # USD a month", round(1000 * new), round(1000 * pi[1]), 80, 20, 1600), same(702 - 622, 80)
says("sees # patients an hour at random, and a visit takes # minutes on average. The standard deviation is also # minutes. A new routine cuts it to # minutes", 4, 12, 12, 6), says(r"$E[S] = #$ and $\rho = #$", 0.2, 0.8)
for word, dev, var in (("Before", 0.2, 0.04), ("After", 0.1, 0.01)):
    w = 4 * (dev**2 + 0.04) / (2 * 0.2)
    says(rf"*{word}:* $E[S^2] = # + # = #$, so $W = \frac{{# \cdot #}}{{# \cdot #}} = #$ hours, or # minutes", var, 0.04, var + 0.04, 4, var + 0.04, 2, 0.2, w, 60 * w)
says("saves # minutes", 48 - 30)
given("lie between 0 and $r$. You start value iteration with $V = 0$. After how many rounds is every value within 1% of $\\frac{r}{1 - \\gamma}$", "the exercise"), says("the discounts # and #", 0.9, 0.99), given(r"= \frac{r}{1 - \gamma}$. So the first", "a formula"), says(r"$\gamma^n \le #$", 0.01), says(r"\frac{\ln #}{\ln \gamma}", 0.01)
says("For # that is # rounds, and for # it is #", 0.9, ceil(log(0.01) / log(0.9)), 0.99, ceil(log(0.01) / log(0.99)))
given("is $1$ for the start", "a formula")

from scipy.optimize import linprog

from book import given, same, says

lines = lambda name: open(f"../code/production-saas-billing-workers-and-iis-ux/opt_saas/{name}.py.out", encoding="utf-8").read().splitlines()[1:]

given("Apex sends 400 orders", "an example"), given("such as SHA-256", "a name"), says("A key here has # random bytes", 32)


def morning(workers, rule, minutes=6):
    """Its own small simulation in steps of one minute."""
    jobs = [[0, 0, minutes] for _ in range(12)] + [[c, t, 1] for c, t in ((1, 2), (2, 5), (3, 9), (1, 14), (2, 21), (3, 27))]
    waiting, running, last, waited, end = list(range(18)), [], {}, [], 0
    now = 0
    while waiting or running:
        running = [(j, stop) for j, stop in running if stop > now]
        while len(running) < workers:
            busy = lambda c: sum(jobs[j][0] == c for j, _ in running)
            ready = [j for j in waiting if jobs[j][1] <= now and (rule != "cap" or busy(jobs[j][0]) < workers - 1)]
            if not ready:
                break
            pick = min(ready, key=lambda j: (jobs[j][1], j) if rule == "first" else (busy(jobs[j][0]), last.get(jobs[j][0], -1), jobs[j][1], j))
            waiting.remove(pick), running.append((pick, now + jobs[pick][2]))
            last[jobs[pick][0]] = now
            end = max(end, now + jobs[pick][2])
            if jobs[pick][0]:
                waited.append(now - jobs[pick][1])
        now += 1
    return round(sum(waited) / 6, 1), end


first, turns, cap = (morning(3, rule) for rule in ("first", "turns", "cap"))
says("wait # minutes on average for a job of one minute. If customers take turns, it is # minutes. All work is done at the same time, after # minutes", first[0], turns[0], first[1]), same([turns[1], cap[0]], [first[1], 0]), says("everything ends after # minutes", cap[1])
says("the small customers wait # minutes with three workers and turns", turns[0]), says("With # workers they wait # minutes, with # or # workers #, and with # workers #. So it takes # workers instead of #", 4, morning(4, "first")[0], 5, 6, morning(5, "first")[0], 7, morning(7, "first")[0], 7, 3), same(morning(6, "first")[0], 3.3)
assert lines("turns")[1].endswith("Apex Bo Cy | Apex Bo Apex | Apex Apex Apex | Apex Apex")
given('"Two plans at a time, 1,000 orders waiting"', "an example"), given("the status 429", "a name")
given("we answer 429", "a name"), says("with # gigabytes, # for the system and the database, and # for each solver: that is # workers, and not #", 16, 2, 3, (16 - 2) // 3, 5)
given('"exit code 137"', "an example"), given("at most 200 products, or with a gap of 1%", "an example")
news = lines("news")
says('"We have a plan for #. No plan is above #."', int(news[4].split()[3].strip(",")), int(news[4].split()[-1])), given("without HTTP/2", "a name")

says("costs # USD a month. A month has $# \\cdot # = #$ seconds. A customer orders # plans a day, with # seconds", 60, 30, 86400, 2592000, 20, 30), says(r"# \cdot # \cdot # = # \text{ seconds}, \qquad \frac{#}{#} \cdot # = # \text", 30, 20, 30, 18000, 18000, 2592000, 60, round(18000 / 2592000 * 60, 2))
says("For example # USD a month with # plans, and # USD for each", 49, 100, 0.40), says("After # of them, the connection breaks. *The message number # had", 50, 50), says("it has # lines for # jobs", 130, 130), given("at least 24 hours", "the source"), says("The bill in the output: # plans, so $# + # \\cdot # = #$ USD", 130, 49, 30, 0.40, 61)
assert lines("bills")[3].endswith("130 61.0") and lines("bills")[5].endswith("130")


def repair(hours, pieces):
    """valve, pump, more machining, more assembly, fewer valves, fewer pumps"""
    result = linprog([0, 0, 18, 30, 40, 90], A_ub=[[2, 1, -1, 0, 0, 0], [1, 2, 0, -1, 0, 0], [-1, 0, 0, 0, -1, 0], [0, -1, 0, 0, 0, -1]], b_ub=[50, 40, -20, -20], bounds=[(0, None)] * 2 + [(0, None if hours else 0)] * 2 + [(0, None if pieces else 0)] * 2)
    return round(result.fun, 6), [round(v, 6) + 0.0 for v in result.x[2:]]


buy, less, both = repair(1, 0), repair(0, 1), repair(1, 1)
same([buy[0], less[0], both[0]], [780, 800, 650]), same(buy[1], [10, 20, 0, 0]), same(less[1], [0, 0, 20, 0]), same(both[1], [0, 15, 5, 0])
says("at least # valves and # pumps. But this week there are only # machining hours and # assembly hours. A valve needs # and # hours, a pump # and #. So both machines would need # hours", 20, 20, 50, 40, 2, 1, 1, 2, 60)
says(r"# for machining at # USD and # for assembly at # USD: $# + # = #$", 10, 18, 20, 30, 180, 600, 780), says(r"costs # USD, and a pump #. With # valves fewer, assembly needs $# \cdot # = #$ hours. That is # USD", 40, 90, 20, 2, 20, 40, 800), says(r"# valves fewer save # hours of machining and # of assembly. So # hours of assembly are missing: $# \cdot # + # \cdot # = #$", 5, 10, 5, 15, 5, 40, 15, 30, 650)
says("cannot make # valves and # pumps this week. Machining is short by # hours and assembly by #. You can (#) buy these hours for # USD, (#) make no valves, for # USD, or (#) make # valves fewer and buy # hours of assembly, for # USD", 20, 20, 10, 20, 1, 780, 2, 800, 3, 5, 15, 650)

apex = lambda assembly: linprog([-40, -50], A_ub=[[2, 1], [1, 2]], b_ub=[100, assembly])
plan = lambda assembly: [round(v, 6) + 0.0 for v in (*apex(assembly).x, -apex(assembly).fun)]
same(plan(80), [40, 20, 2600]), same(plan(170), [10, 80, 4400]), same(plan(210), [0, 100, 5000]), same(plan(200)[2], 5000)
says("What if we had # more hours", 90), says("has # machining hours and # assembly hours, makes # valves and # pumps, and earns # USD. One more hour of assembly is worth # USD", 100, 80, 40, 20, 2600, 20), says(r"*# hours more,* so #: the plan becomes # valves and # pumps, and earns #. That is exactly $# \cdot #$", 90, 170, 10, 80, 4400, 90, 20), says("*# hours more,* so #: the plan becomes # pumps and no valves, and earns #. The promise would have been #. Above # hours", 130, 210, 100, 5000, 2600 + 130 * 20, 200), says('"Beyond # hours', 200), given('"99.99%"', "an example")

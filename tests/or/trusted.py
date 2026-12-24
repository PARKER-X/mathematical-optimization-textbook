"""Random problems with the answers of trusted solvers, for the tests of src/lib/or/.

`npm run trusted` runs this file and saves what it prints. One line per problem, as JSON.
"""

import json
import sys
from fractions import Fraction
from random import Random

import cvxpy as cp
import numpy as np
from ortools.graph.python import min_cost_flow
sys.path.append("../../code/end-to-end-optimization-saas-project/opt_saas")
from jobs import Jobs
from scipy.optimize import Bounds, LinearConstraint, linprog, milp

random = Random(5)
STATUS = {0: "optimal", 2: "infeasible", 3: "unbounded"}


def show(kind, **case):
    print(json.dumps({"kind": kind, **case}, separators=(",", ":")))


def tidy(value):
    return round(float(value), 7) + 0.0


def limits(rows):
    """The constraints as HiGHS wants them: lower <= A x <= upper."""
    lower = [-np.inf if relation == "<=" else rhs for _, relation, rhs in rows]
    upper = [np.inf if relation == ">=" else rhs for _, relation, rhs in rows]
    return LinearConstraint(np.array([a for a, _, _ in rows], dtype=float), lower, upper)


def solve(goal, c, rows, whole=False):
    """Status and best value, or None. HiGHS may not know which of two failures it met, so ask it twice."""
    sign = -1 if goal == "max" else 1
    options = dict(constraints=limits(rows), integrality=np.full(len(c), int(whole)), bounds=Bounds(0, np.inf))
    if not milp(np.zeros(len(c)), **options).success:
        return "infeasible", None
    result = milp(sign * np.array(c, dtype=float), options={"mip_rel_gap": 0}, **options)
    return ("optimal", tidy(sign * result.fun)) if result.success else ("unbounded", None)


def random_program(variables, constraints, relations, low=-4):
    goal = random.choice(["max", "min"])
    c = [random.randint(-6, 9) for _ in range(variables)]
    rows = []
    for _ in range(constraints):
        a = [random.choice([0, random.randint(low, 9)]) for _ in range(variables)]
        if not any(a):
            a[random.randrange(variables)] = random.randint(1, 5)
        rows.append([a, random.choice(relations), random.choice([0, random.randint(-6, 30), random.randint(1, 60) / 2])])
    return goal, c, rows


# Fractions, against Python's own
for _ in range(60):
    a, b = (Fraction(random.randint(-400, 400), random.randint(1, 60)) for _ in range(2))
    b = b or Fraction(1, 7)
    show("fraction", a=str(a), b=str(b), sum=str(a + b), difference=str(a - b), product=str(a * b), quotient=str(a / b),
         floor=a.__floor__(), ceil=a.__ceil__(), order=(a > b) - (a < b), float=float(a))

# Linear programs. Repeated rows and zeros on the right give ties, redundant rows and degenerate corners.
for number in range(500):
    goal, c, rows = random_program(random.randint(1, 5), random.randint(1, 6), ["<=", "<=", "<=", ">=", "="])
    if number % 5 == 0:
        a, relation, rhs = rows[0]
        rows.append([[2 * v for v in a], relation, 2 * rhs])
    status, value = solve(goal, c, rows)
    show("lp", goal=goal, c=c, rows=rows, status=status, value=value)

# Whole numbers, with every variable limited so that the search ends
for _ in range(150):
    variables = random.randint(1, 4)
    goal, c, rows = random_program(variables, random.randint(1, 4), ["<=", "<=", "<=", ">=", "="], low=-3)
    rows += [[[int(i == j) for j in range(variables)], "<=", random.randint(2, 12) + 0.5] for i in range(variables)]
    status, value = solve(goal, c, rows, whole=True)
    show("whole", goal=goal, c=c, rows=rows, status=status, value=value)

# The best value as one right-hand side changes, at nine places
for _ in range(120):
    while True:
        goal, c, rows = random_program(random.randint(2, 4), random.randint(2, 4), ["<=", "<=", "<=", ">=", "="])
        if solve(goal, c, rows)[0] == "optimal":
            break
    row = random.randrange(len(rows))
    values = []
    for at in range(-10, 31, 5):
        moved = [[a, relation, at if i == row else rhs] for i, (a, relation, rhs) in enumerate(rows)]
        values.append(solve(goal, c, moved)[1])
    show("curve", goal=goal, c=c, rows=rows, row=row, values=values)

# Flows, against OR-Tools
for _ in range(120):
    size = random.randint(2, 7)
    arcs = [[*random.sample(range(size), 2), random.randint(0, 9), random.randint(0, 12)] for _ in range(random.randint(1, 16))]
    supplies = [0] * size
    for _ in range(random.randint(1, 3)):
        a, b = random.sample(range(size), 2)
        amount = random.randint(1, 9)
        supplies[a] += amount
        supplies[b] -= amount
    solver = min_cost_flow.SimpleMinCostFlow()
    for start, end, cost, capacity in arcs:
        solver.add_arc_with_capacity_and_unit_cost(start, end, capacity, cost)
    for node, supply in enumerate(supplies):
        solver.set_node_supply(node, supply)
    assert solver.solve_max_flow_with_min_cost() == solver.OPTIMAL
    show("flow", arcs=arcs, supplies=supplies, sent=solver.maximum_flow(), cost=solver.optimal_cost())

# The closest point under one linear constraint, against a cone solver
for _ in range(25):
    size = random.randint(1, 4)
    target = [random.randint(-9, 9) for _ in range(size)]
    normal = [random.choice([-3, -2, -1, 1, 2, 3]) for _ in range(size)]
    limit = random.randint(-12, 12)
    x = cp.Variable(size)
    constraint = np.array(normal) @ x <= limit
    cp.Problem(cp.Minimize(cp.sum_squares(x - np.array(target))), [constraint]).solve(solver=cp.CLARABEL)
    show("closest", target=target, normal=normal, limit=limit,
         x=[round(float(v), 4) + 0.0 for v in x.value], multiplier=round(float(constraint.dual_value), 4) + 0.0)

# Systems of linear equations, against NumPy
for _ in range(25):
    size = random.randint(1, 5)
    matrix = [[random.randint(-9, 9) for _ in range(size)] for _ in range(size)]
    if abs(np.linalg.det(matrix)) < 0.5:
        continue
    rhs = [random.randint(-20, 20) for _ in range(size)]
    show("system", matrix=matrix, rhs=rhs, x=[tidy(v) for v in np.linalg.solve(matrix, rhs)])

# Queues, against the balance of every state solved as a system of linear equations
for number in range(60):
    service, servers = random.randint(2, 20), random.randint(1, 8)
    kind = number % 4
    load = random.uniform(0.2, 0.9) if kind == 0 else random.uniform(0.2, 1.8)
    arrivals = round(load * service * servers, 2)
    room = servers + (random.randint(0, 12) if kind == 1 else 0) if kind in (1, 2) else None
    gives_up = random.randint(2, 30) if kind == 3 else 0
    states = room + 1 if room else 420
    leaving = [min(n, servers) * service + max(n - servers, 0) * gives_up for n in range(states)]
    rates = np.zeros((states, states))
    for n in range(states - 1):
        rates[n, n + 1], rates[n + 1, n] = arrivals, leaving[n + 1]
    balance = (rates - np.diag(rates.sum(axis=1))).T
    balance[0] = 1
    p = np.linalg.solve(balance, np.eye(states)[0])
    n = np.arange(states)
    queue = {"arrivals": arrivals, "service": service, "servers": servers}
    show("queue", **queue, **({"room": room} if room else {}), **({"givesUp": gives_up} if gives_up else {}),
         empty=tidy(p[0]), inSystem=tidy(p @ n), waiting=tidy(p @ np.maximum(n - servers, 0)), full=tidy(p[-1]) if room else 0)

# The job table of the optimization service: random events, and the rows after each of them
for _ in range(40):
    jobs, ids, now, events = Jobs(":memory:"), [], 0, []
    for _ in range(40):
        now += random.randint(1, 20)
        kind = random.choice(["submit", "claim", "claim", "renew", "finish", "fail"] if ids else ["submit"])
        if kind == "submit":
            details = [random.choice("abcd")]
            id = jobs.submit("someone", details[0], {}, now=now)["id"]
            ids += [id] if id not in ids else []
            result = ids.index(id) + 1
        elif kind == "claim":
            details = [now]
            job = jobs.claim(now=now)
            result = ids.index(job["id"]) + 1 if job else 0
        else:
            number, attempt = random.randint(1, len(ids)), random.randint(1, 3)
            again = random.random() < 0.7
            arguments = {"renew": [now], "finish": ["plan"], "fail": ["problem", again]}[kind]
            details = [number, attempt, *arguments]
            result = getattr(jobs, kind)(ids[number - 1], attempt, *arguments)
        rows = [[r["state"], r["attempt"], r["lease_until"]] for r in jobs.rows("SELECT * FROM jobs ORDER BY created")]
        events.append([kind, details, result, rows])
    show("jobs", events=events)

# Programs whose variables may also be negative, or anything
BOUNDS = {">=0": (0, np.inf), "<=0": (-np.inf, 0), "free": (-np.inf, np.inf)}
for _ in range(150):
    goal, c, rows = random_program(random.randint(1, 4), random.randint(1, 4), ["<=", ">=", "="])
    signs = [random.choice(list(BOUNDS)) for _ in c]
    if random.random() < 0.6:  # Most random ones have no optimum. This one gets a feasible plan and allowed prices.
        plan = [random.randint(*{">=0": (0, 5), "<=0": (-5, 0), "free": (-5, 5)}[sign]) for sign in signs]
        rows = [[a, relation, sum(v * x for v, x in zip(a, plan)) + {"<=": 1, ">=": -1, "=": 0}[relation] * random.randint(0, 6)] for a, relation, _ in rows]
        better = 1 if goal == "max" else -1
        prices = [better * {"<=": 1, ">=": -1, "=": random.choice([1, -1])}[relation] * random.randint(0, 5) for _, relation, _ in rows]
        slack = {">=0": -1, "<=0": 1, "free": 0}
        c = [sum(row[0][j] * y for row, y in zip(rows, prices)) + better * slack[sign] * random.randint(0, 5) for j, sign in enumerate(signs)]
    bounds = Bounds(*zip(*(BOUNDS[sign] for sign in signs)))
    options = dict(constraints=limits(rows), bounds=bounds)
    factor = -1 if goal == "max" else 1
    if not milp(np.zeros(len(c)), **options).success:
        status, value = "infeasible", None
    else:
        result = milp(factor * np.array(c, dtype=float), **options)
        status, value = ("optimal", tidy(factor * result.fun)) if result.success else ("unbounded", None)
    show("signed", goal=goal, c=c, rows=rows, signs=signs, status=status, value=value)


# How formulas bend, against the rules of CVXPY
X, P = cp.Variable(), cp.Variable(nonneg=True)
NAMES = {"x": X, "p": P, "square": cp.square, "abs": cp.abs, "exp": cp.exp, "inv": cp.inv_pos, "sqrt": cp.sqrt,
         "log": cp.log, "max": cp.maximum, "min": cp.minimum, "norm": lambda *parts: cp.norm(cp.hstack(parts))}


def random_formula(depth):
    if depth == 0:
        return random.choice(["x", "x", "p"])
    kind = random.randrange(5)
    inner = random_formula(depth - 1)
    if kind == 0:
        return f"{inner} {random.choice('+-')} {random.choice([str(random.randint(1, 4)), random_formula(depth - 1)])}"
    if kind == 1:
        return f"{random.choice(['2', '0.5', '-3'])} * ({inner})"
    if kind == 2:
        return f"{random.choice(['max', 'min', 'norm'])}({inner}, {random.choice(['1', random_formula(depth - 1)])})"
    return f"{random.choice(['square', 'abs', 'exp', 'inv', 'sqrt', 'log'])}({inner})"


for _ in range(300):
    text = random_formula(random.randint(1, 4))
    found = eval(text, NAMES)
    bend = ("constant" if found.is_constant() else "straight" if found.is_affine() else "convex" if found.is_convex()
            else "concave" if found.is_concave() else "unknown")
    show("formula", text=text, bend=bend, sign="plus" if found.is_nonneg() else "minus" if found.is_nonpos() else "unknown")

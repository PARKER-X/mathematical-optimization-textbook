"""PuLP normally solves with CBC, a program that cannot run in a browser. This hands its models to the page's HiGHS.

Importing this file is enough: from then on every solve() uses it. It is packed together with PuLP by "npm run code".
"""

import json

import pulp
from page_solver import solve


def tidy(value):
    """The 8 digits that PuLP also gets from CBC, so 1165 is not shown as 1164.9999999999998.

    HiGHS may miss a limit by 0.000001 in models with whole numbers, so smaller values mean zero.
    """
    return float(f"{value:.8g}") if abs(value) > 1e-6 else 0.0


class PageHiGHS(pulp.LpSolver):
    name = "HiGHS"

    def __init__(self, mip=True, msg=True, timeLimit=None, gapRel=None, **ignored):
        super().__init__(mip=mip, msg=msg, timeLimit=timeLimit)
        self.gapRel = gapRel

    def available(self):
        return True

    def actualSolve(self, lp, **ignored):
        variables = lp.variables()
        place = {variable.name: i for i, variable in enumerate(variables)}
        rows = list(lp.constraints.values())
        cost = {variable.name: value for variable, value in lp.objective.items()}
        answer = json.loads(solve(json.dumps({
            "goal": "max" if lp.sense == pulp.LpMaximize else "min",
            "constant": lp.objective.constant,
            "variables": [
                {"name": v.name, "cost": cost.get(v.name, 0), "lower": v.lowBound, "upper": v.upBound,
                 "whole": bool(self.mip) and v.cat == pulp.LpInteger}
                for v in variables
            ],
            # A constraint "terms + constant <= 0" is "terms <= -constant"
            "constraints": [
                {"name": row.name or "", "terms": [[place[v.name], value] for v, value in row.items()],
                 "lower": -row.constant if row.sense != pulp.LpConstraintLE else None,
                 "upper": -row.constant if row.sense != pulp.LpConstraintGE else None}
                for row in rows
            ],
        }), self.timeLimit, self.gapRel))

        if answer["x"] is not None:
            for v, value in zip(variables, answer["x"]):
                v.varValue = float(round(value)) if v.cat == pulp.LpInteger else tidy(value)
            for row, value in zip(rows, answer["activity"]):
                row.slack = -1 * (row.constant + tidy(value))
        if answer["prices"] is not None:
            for row, price in zip(rows, answer["prices"]):
                row.pi = tidy(price)
            for v, price in zip(variables, answer["reducedCosts"]):
                v.dj = tidy(price)

        found = answer["x"] is not None
        status, solution = {
            "optimal": (pulp.LpStatusOptimal, pulp.LpSolutionOptimal),
            "infeasible": (pulp.LpStatusInfeasible, pulp.LpSolutionInfeasible),
            "unbounded": (pulp.LpStatusUnbounded, pulp.LpSolutionUnbounded),
            # Like CBC, PuLP calls a plan found within the time limit "Optimal" and says "feasible" in sol_status
            "stopped": (pulp.LpStatusOptimal, pulp.LpSolutionIntegerFeasible) if found else (pulp.LpStatusNotSolved, pulp.LpSolutionNoSolutionFound),
            "failed": (pulp.LpStatusUndefined, pulp.LpSolutionNoSolutionFound),
        }[answer["status"]]
        lp.assignStatus(status, solution)
        return status


class PageCBC(PageHiGHS):
    """What a listing gets that asks for CBC by name."""


for module in (pulp, pulp.apis, pulp.pulp):
    module.PULP_CBC_CMD = module.COIN_CMD = PageCBC
    module.HiGHS = PageHiGHS
    module.LpSolverDefault = PageHiGHS()

"""The whole optimizer behind one function."""
import time
from dataclasses import replace

from optimization.by_hand import plan_by_hand
from optimization.check import problems
from optimization.columns import Columns, fine, round_up
from optimization.job import Job, Plan
from optimization.leftovers import add_patterns_for_leftovers
from optimization.patterns import full_patterns
from optimization.whole_bars import whole_bars

FEW = 20_000  # so many steps to list every pattern take a fraction of a second


class WrongPlan(Exception):
    """The optimizer made a mistake. Nobody should cut metal by such a plan."""


def make_plan(job: Job, seconds: float = 10.0) -> Plan:
    end = time.monotonic() + seconds
    by_hand = plan_by_hand(job)
    columns = Columns(job, [pattern for pattern, _ in by_hand.cuts])
    lowest = columns.improve(until=time.monotonic() + seconds / 2)
    bound = None if lowest is None else round_up(lowest, job)

    plans = [by_hand]
    if with_fines(by_hand, job) != bound:
        every = full_patterns(job, limit=FEW)
        if every is None:
            add_patterns_for_leftovers(columns, until=time.monotonic() + seconds / 5)
        left = max(1.0, end - time.monotonic())
        found, certain = whole_bars(job, every or columns.patterns, target=bound, seconds=left)
        if found:
            plans.append(found)
            if every and certain:
                bound = with_fines(found, job)  # nothing is cheaper among all the patterns there are

    best = replace(min(plans, key=lambda plan: with_fines(plan, job)), lowest=bound)
    if mistakes := problems(job, best):
        raise WrongPlan("; ".join(mistakes))
    return best


def with_fines(plan: Plan, job: Job) -> int:
    return plan.cost + fine(job) * sum(plan.missing)

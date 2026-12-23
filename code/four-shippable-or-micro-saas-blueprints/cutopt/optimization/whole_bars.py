"""Whole bars only: the integer program that picks from the patterns found."""
import highspy

from optimization.by_hand import tidy
from optimization.columns import fine
from optimization.job import Job, Pattern, Plan


def whole_bars(
    job: Job, patterns: list[Pattern], target: int | None, seconds: float
) -> tuple[Plan | None, bool]:
    """The best plan found with these patterns, and whether it is certain that they allow no better one."""
    h = highspy.Highs()
    h.silent()
    h.setOptionValue("time_limit", seconds)
    h.setOptionValue("mip_rel_gap", 0.0)
    if target is not None:
        h.setOptionValue("objective_target", target + 0.5)  # nothing can be cheaper, so stop there

    times = [h.addIntegral(lb=0) for _ in patterns]
    uncut = [h.addIntegral(lb=0, ub=piece.quantity) for piece in job.pieces]
    for i, piece in enumerate(job.pieces):
        h.addConstr(sum((p.counts[i] * x for p, x in zip(patterns, times) if p.counts[i]), uncut[i]) >= piece.quantity)
    for b, bar in enumerate(job.bars):
        using = [x for p, x in zip(patterns, times) if p.bar == b]
        if bar.available is not None and using:
            h.addConstr(sum(using) <= bar.available)

    cost = sum(job.bars[p.bar].price * x for p, x in zip(patterns, times))
    h.minimize(cost + sum(fine(job) * u for u in uncut))
    if h.getInfo().primal_solution_status != highspy.SolutionStatus.kSolutionStatusFeasible:
        return None, False
    plan = tidy({p: round(h.val(x)) for p, x in zip(patterns, times) if h.val(x) > 0.5}, job)
    return plan, h.getModelStatus() == highspy.HighsModelStatus.kOptimal

"""More patterns, for whole bars. Cut only the full bars of the best plan with fractions, plan what is left over
as an order of its own, and repeat. The patterns that this needs are often those that column generation missed."""
import time
from dataclasses import replace

from optimization.columns import Columns
from optimization.job import Job, Pattern


def add_patterns_for_leftovers(columns: Columns, until: float) -> None:
    job = columns.job
    while any(piece.quantity for piece in job.pieces) and time.monotonic() < until:
        rest = Columns(job, [smaller(pattern, job) for pattern in columns.patterns])
        if rest.improve(until) is None:
            return
        for pattern in rest.patterns:
            columns.add(pattern)

        amounts = rest.amounts()
        times = [int(amount + 1e-6) for amount in amounts]
        if not any(times):
            most_used = max(range(len(amounts)), key=lambda k: amounts[k])
            if amounts[most_used] < 1e-6:
                return  # only uncut pieces are left, because the stock is used up
            times[most_used] = 1
        job = after(job, list(zip(rest.patterns, times)))


def smaller(pattern: Pattern, job: Job) -> Pattern:
    """The pattern without the pieces that nobody needs any more."""
    return Pattern(pattern.bar, tuple(min(count, piece.quantity) for count, piece in zip(pattern.counts, job.pieces)))


def after(job: Job, cuts: list[tuple[Pattern, int]]) -> Job:
    """What is still to be cut, and the stock that is left."""
    cut = [sum(p.counts[i] * times for p, times in cuts) for i in range(len(job.pieces))]
    used = [sum(times for p, times in cuts if p.bar == b) for b in range(len(job.bars))]
    return replace(
        job,
        pieces=tuple(replace(piece, quantity=max(0, piece.quantity - n)) for piece, n in zip(job.pieces, cut)),
        bars=tuple(
            bar if bar.available is None else replace(bar, available=max(0, bar.available - n))
            for bar, n in zip(job.bars, used)
        ),
    )

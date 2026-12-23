"""Column generation: start with a few patterns, and add only those that make the plan cheaper."""
import time
from math import ceil, gcd

import highspy

from optimization.job import Job, Pattern
from optimization.patterns import BestPattern


def fine(job: Job) -> int:
    """The price of leaving a piece uncut: more than the dearest bar, so a piece that can have a bar gets one.
    A multiple of the greatest number that divides every price."""
    unit = gcd(*(bar.price for bar in job.bars)) or 1
    return max(bar.price for bar in job.bars) + unit


class Columns:
    """The plan with fractions of bars allowed, over the patterns known so far."""

    def __init__(self, job: Job, patterns: list[Pattern]):
        self.job = job
        self.patterns: list[Pattern] = []
        self.known: set[Pattern] = set()
        self.search = BestPattern(job)
        self.lp = highspy.Highs()
        self.lp.silent()
        infinity = highspy.kHighsInf
        for piece in job.pieces:  # one row per piece: cut at least as many as ordered
            self.lp.addRow(piece.quantity, infinity, 0, [], [])
        for bar in job.bars:  # one row per bar: use at most as many as there are
            self.lp.addRow(-infinity, infinity if bar.available is None else bar.available, 0, [], [])
        for i in range(len(job.pieces)):  # one column per piece: leave it uncut, and pay the fine
            self.lp.addCol(fine(job), 0, infinity, 1, [i], [1])
        for pattern in patterns:
            self.add(pattern)

    def add(self, pattern: Pattern) -> bool:
        if pattern in self.known or not any(pattern.counts):
            return False
        self.known.add(pattern)
        self.patterns.append(pattern)
        rows = [i for i, count in enumerate(pattern.counts) if count] + [len(self.job.pieces) + pattern.bar]
        numbers = [count for count in pattern.counts if count] + [1]
        self.lp.addCol(self.job.bars[pattern.bar].price, 0, highspy.kHighsInf, len(rows), rows, numbers)
        return True

    def improve(self, until: float) -> float | None:
        """Adds patterns until none makes the plan cheaper. Returns that lowest cost, or None if time ran out."""
        pieces = len(self.job.pieces)
        while time.monotonic() < until:
            self.lp.run()
            values = list(self.lp.getSolution().row_dual)
            added = False
            for value, pattern in self.search.find(values[:pieces]):
                price = self.job.bars[pattern.bar].price - values[pieces + pattern.bar]
                if value > price + 1e-6:
                    added |= self.add(pattern)
            if not added:
                return self.lp.getInfo().objective_function_value
        return None

    def amounts(self) -> list[float]:
        """How often each pattern is used, in the order of self.patterns."""
        return list(self.lp.getSolution().col_value)[len(self.job.pieces):]


def round_up(lowest: float, job: Job) -> int:
    """Every total is a multiple of the greatest number that divides all the prices, so the bound is too."""
    unit = gcd(*(bar.price for bar in job.bars)) or 1
    return ceil(lowest / unit - 1e-6) * unit

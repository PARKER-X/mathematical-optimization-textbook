import random
from dataclasses import replace
from functools import lru_cache
from itertools import product

import pytest

from optimization.by_hand import plan_by_hand
from optimization.check import problems
from optimization.columns import fine
from optimization.job import Bar, Job, Pattern, Piece, Plan
from optimization.planner import make_plan

INCH = 64  # one step is 1/64 inch


def job(pieces, bars, blade=0):
    return Job(tuple(Piece(*p) for p in pieces), tuple(Bar(*b) for b in bars), blade)


TABLE = job([("rail", 39 * INCH, 2), ("leg", 30 * INCH, 4)], [("bar", 100 * INCH, 4000)], INCH // 8)


def test_longest_first_can_waste_a_bar():
    assert plan_by_hand(TABLE).bars == 3
    plan = make_plan(TABLE)
    assert plan.cuts == ((Pattern(0, (1, 2)), 2),)
    assert plan.best


def test_the_last_piece_needs_no_cut():
    halves = job([("half", 50 * INCH - 8, 2)], [("bar", 100 * INCH, 1)], 16)
    assert make_plan(halves).bars == 1
    assert make_plan(replace(halves, blade=17)).bars == 2


def test_offcuts_are_used_first():
    plan = make_plan(job([("shelf", 30 * INCH, 4)], [("new", 96 * INCH, 3000), ("offcut", 31 * INCH, 0, 2)]))
    assert plan.cost == 3000 and plan.best


def test_missing_pieces_are_named():
    plan = make_plan(job([("long", 60 * INCH, 3), ("short", 20 * INCH, 1)], [("offcut", 90 * INCH, 0, 2)]))
    assert plan.missing == (1, 0)
    assert not plan.best


def cheapest(a_job: Job) -> int:
    """The lowest cost with fines, found by trying everything."""

    @lru_cache(maxsize=None)
    def rest(needed: tuple[int, ...], stock: tuple[int, ...]) -> int:
        if not any(needed):
            return 0
        best = fine(a_job) * sum(needed)
        for b, bar in enumerate(a_job.bars):
            if stock[b] == 0:
                continue
            for counts in product(*(range(n + 1) for n in needed)):
                room = a_job.room(bar) - sum(n * a_job.takes(piece) for n, piece in zip(counts, a_job.pieces))
                if any(counts) and room >= 0:
                    left = tuple(n - k for n, k in zip(needed, counts))
                    best = min(best, bar.price + rest(left, (*stock[:b], stock[b] - 1, *stock[b + 1 :])))
        return best

    return rest(
        tuple(piece.quantity for piece in a_job.pieces),
        tuple(-1 if bar.available is None else bar.available for bar in a_job.bars),
    )


@pytest.mark.parametrize("seed", range(40))
def test_small_jobs_against_trying_everything(seed):
    r = random.Random(seed)
    small = job(
        [(f"p{i}", r.randint(12, 60), r.randint(1, 3)) for i in range(3)],
        [("long", 100, 10), ("short", 65, 7), ("offcut", 40, 0, r.randint(0, 2))][: r.randint(1, 3)],
        r.randint(0, 3),
    )
    if r.random() < 0.3:  # sometimes there are too few bars for everything
        small = replace(small, bars=tuple(replace(bar, available=1) for bar in small.bars))
    plan = make_plan(small)
    assert plan.cost + fine(small) * sum(plan.missing) == cheapest(small) == plan.lowest


@pytest.mark.parametrize("seed", range(4))
def test_large_jobs_are_right_and_no_worse_than_by_hand(seed):
    r = random.Random(seed)
    large = job(
        [(f"p{i}", r.randint(50, 440) * 16, r.randint(1, 20)) for i in range(25)],
        [("bar", 240 * INCH, 6000), ("offcut", 70 * INCH, 0, 3)],
        8,
    )
    plan = make_plan(large, seconds=3)  # raises WrongPlan if the second count disagrees
    assert plan.lowest <= plan.cost <= plan_by_hand(large).cost


def test_the_second_count_finds_mistakes():
    right = make_plan(TABLE)
    too_full = Plan(((Pattern(0, (2, 1)), 1), (Pattern(0, (0, 3)), 1)), (0, 0), 8000)
    assert problems(TABLE, right) == []
    assert "are cut from bar" in problems(TABLE, too_full)[0]
    assert problems(TABLE, replace(right, cost=1)) != []
    assert problems(TABLE, replace(right, missing=(0, 1))) != []

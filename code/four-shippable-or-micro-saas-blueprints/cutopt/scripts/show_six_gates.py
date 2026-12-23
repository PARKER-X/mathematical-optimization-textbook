"""One order, planned twice: longest pieces first, and by the optimizer."""
from optimization.by_hand import plan_by_hand
from optimization.job import Bar, Job, Piece, Plan
from optimization.planner import make_plan

INCH = 64  # one step is 1/64 inch

SIX_GATES = Job(
    pieces=(
        Piece("Post", 81 * INCH, 6),
        Piece("Top rail", 54 * INCH + 48, 6),
        Piece("Bottom rail", 44 * INCH + 16, 6),
        Piece("Brace", 34 * INCH + 16, 12),
        Piece("Foot", 11 * INCH + 16, 12),
    ),
    bars=(Bar("New bar", 240 * INCH, 6400), Bar("Offcut", 71 * INCH + 32, 0, available=3)),
    blade=INCH // 8,
)


def show(title: str, plan: Plan, job: Job) -> None:
    print(f"{title}: {plan.cost / 100:.0f} USD")
    for pattern, times in plan.cuts:
        pieces = ", ".join(f"{n} {piece.name}" for n, piece in zip(pattern.counts, job.pieces) if n)
        print(f"  {times} x {job.bars[pattern.bar].name}: {pieces}")


if __name__ == "__main__":
    show("Longest first", plan_by_hand(SIX_GATES), SIX_GATES)
    plan = make_plan(SIX_GATES)
    show("Optimizer", plan, SIX_GATES)
    print("No plan can be cheaper." if plan.best else f"The lowest cost possible is {plan.lowest / 100:.0f} USD.")

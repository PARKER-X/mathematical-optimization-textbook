"""Counts a finished plan again, from the order alone. It uses nothing of what the optimizer worked out."""
from optimization.job import Job, Plan


def problems(job: Job, plan: Plan) -> list[str]:
    found = []
    cut = [0] * len(job.pieces)
    used = [0] * len(job.bars)
    for pattern, times in plan.cuts:
        bar = job.bars[pattern.bar]
        lengths = [piece.length for piece, count in zip(job.pieces, pattern.counts) for _ in range(count)]
        needed = sum(lengths) + job.blade * (len(lengths) - 1)
        if times < 1 or not lengths or min(pattern.counts) < 0:
            found.append("a pattern that cuts nothing")
        if needed > bar.length:
            found.append(f"{needed} steps are cut from {bar.name}, which has {bar.length}")
        used[pattern.bar] += times
        for i, count in enumerate(pattern.counts):
            cut[i] += count * times

    for piece, got, missing in zip(job.pieces, cut, plan.missing):
        if missing < 0 or got + missing != piece.quantity:
            found.append(f"{got} of {piece.name} are cut and {missing} missing, but {piece.quantity} were ordered")
    for bar, count in zip(job.bars, used):
        if bar.available is not None and count > bar.available:
            found.append(f"{count} of {bar.name} are used, but there are {bar.available}")
    if plan.cost != sum(bar.price * count for bar, count in zip(job.bars, used)):
        found.append("the cost is not the price of the bars used")
    if plan.lowest is not None and not any(plan.missing) and plan.cost < plan.lowest:
        found.append("the plan costs less than the lowest cost possible")
    return found

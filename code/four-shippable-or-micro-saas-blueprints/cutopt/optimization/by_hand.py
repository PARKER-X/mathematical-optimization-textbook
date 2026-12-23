"""The plan a careful person makes: longest pieces first, each into the first bar that still has room."""
from optimization.job import Job, Pattern, Plan


def tidy(cuts: dict[Pattern, int], job: Job) -> Plan:
    """A plan from patterns and how often each is used, with the pieces that are too many taken out again."""
    extra = [
        sum(pattern.counts[i] * times for pattern, times in cuts.items()) - piece.quantity
        for i, piece in enumerate(job.pieces)
    ]
    tidied: dict[Pattern, int] = {}
    for pattern, times in cuts.items():
        for _ in range(times):
            counts = list(pattern.counts)
            for i, count in enumerate(counts):
                out = max(0, min(count, extra[i]))
                counts[i] -= out
                extra[i] -= out
            if any(counts):
                kept = Pattern(pattern.bar, tuple(counts))
                tidied[kept] = tidied.get(kept, 0) + 1
    return Plan(
        cuts=tuple(sorted(tidied.items(), key=lambda cut: (cut[0].bar, [-count for count in cut[0].counts]))),
        missing=tuple(max(0, -more) for more in extra),
        cost=sum(job.bars[pattern.bar].price * times for pattern, times in tidied.items()),
    )


def plan_by_hand(job: Job) -> Plan:
    left = [bar.available for bar in job.bars]
    # Bars already paid for come first, then those that cost least for their length
    order = sorted(range(len(job.bars)), key=lambda b: (job.bars[b].price / job.bars[b].length, job.bars[b].length))
    started: list[tuple[int, int, list[int]]] = []  # the bar, the room left on it, the pieces on it

    for i in sorted(range(len(job.pieces)), key=lambda i: -job.pieces[i].length):
        takes = job.takes(job.pieces[i])
        for _ in range(job.pieces[i].quantity):
            for at, (bar, room, counts) in enumerate(started):
                if takes <= room:
                    counts[i] += 1
                    started[at] = (bar, room - takes, counts)
                    break
            else:
                fits = [b for b in order if takes <= job.room(job.bars[b]) and left[b] != 0]
                if not fits:
                    break  # no bar left for this piece, so none for the next one like it
                bar = fits[0]
                if left[bar] is not None:
                    left[bar] -= 1
                started.append((bar, job.room(job.bars[bar]) - takes, [int(j == i) for j in range(len(job.pieces))]))

    cuts: dict[Pattern, int] = {}
    for bar, _, counts in started:
        pattern = Pattern(bar, tuple(counts))
        cuts[pattern] = cuts.get(pattern, 0) + 1
    return tidy(cuts, job)

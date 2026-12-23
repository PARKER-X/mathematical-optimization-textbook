"""Ways to cut one bar: the most valuable one, or all of them."""
from math import gcd

import numpy as np

from optimization.job import Job, Pattern


class BestPattern:
    """Finds the most valuable way to fill a bar, when each piece has a value. One table answers for every bar."""

    def __init__(self, job: Job):
        self.job = job
        self.longest = max(job.bars, key=lambda bar: bar.length)
        # If every length is a multiple of 8 steps, the table can go in strides of 8
        self.stride = gcd(*(job.takes(piece) for piece in job.pieces))
        # 13 equal pieces are offered as bundles of 1, 2, 4 and 6: every number from 0 to 13 is a sum of these
        self.bundles: list[tuple[int, int]] = []
        for i, piece in enumerate(job.pieces):
            left, size = job.most(piece, self.longest), 1
            while left > 0:
                self.bundles.append((i, min(size, left)))
                left -= size
                size *= 2

    def find(self, values: list[float]) -> list[tuple[float, Pattern]]:
        """For each bar, the greatest value that fits on it and the pattern that has it."""
        job, stride = self.job, self.stride
        rooms = [job.room(bar) // stride for bar in job.bars]
        best = np.zeros(max(rooms) + 1)  # best[r]: the greatest value in r strides of room, so far
        taken = np.zeros((len(self.bundles), len(best)), dtype=bool)

        for k, (i, size) in enumerate(self.bundles):
            takes = size * job.takes(job.pieces[i]) // stride
            if takes < len(best):
                with_it = best[:-takes] + size * values[i]
                taken[k, takes:] = with_it > best[takes:] + 1e-12
                best[takes:] = np.maximum(best[takes:], with_it)

        found = []
        for b, room in enumerate(rooms):
            counts, r = [0] * len(job.pieces), room
            for k in reversed(range(len(self.bundles))):  # walk back through the decisions
                if taken[k, r]:
                    i, size = self.bundles[k]
                    counts[i] += size
                    r -= size * job.takes(job.pieces[i]) // stride
            found.append((float(best[room]), Pattern(b, tuple(counts))))
        return found


def full_patterns(job: Job, limit: int) -> list[Pattern] | None:
    """Every pattern with no room for one more piece, or None if looking for them takes more steps than the limit."""
    found, steps = [], 0
    for b, bar in enumerate(job.bars):
        started = [((), job.room(bar))]  # how many of the first pieces, and the room left
        while started:
            steps += 1
            if steps > limit:
                return None
            counts, room = started.pop()
            if len(counts) < len(job.pieces):
                piece = job.pieces[len(counts)]
                takes = job.takes(piece)
                started += [((*counts, n), room - n * takes) for n in range(min(piece.quantity, room // takes) + 1)]
            elif all(room < job.takes(piece) or n == piece.quantity for n, piece in zip(counts, job.pieces)):
                found.append(Pattern(b, counts))
    return found

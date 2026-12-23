"""What goes into the optimizer and what comes out. Every length is a whole number of steps and every price a
whole number of cents, so nothing is ever rounded."""
from dataclasses import dataclass


@dataclass(frozen=True)
class Piece:
    name: str
    length: int
    quantity: int


@dataclass(frozen=True)
class Bar:
    name: str
    length: int
    price: int
    available: int | None = None  # None: as many as you like


@dataclass(frozen=True)
class Job:
    pieces: tuple[Piece, ...]
    bars: tuple[Bar, ...]
    blade: int = 0

    def room(self, bar: Bar) -> int:
        """The last piece needs no cut after it, so the bar gets one blade width back."""
        return bar.length + self.blade

    def takes(self, piece: Piece) -> int:
        """A piece takes its own length and the cut beside it."""
        return piece.length + self.blade

    def most(self, piece: Piece, bar: Bar) -> int:
        """How many of this piece could come out of one such bar."""
        return min(piece.quantity, self.room(bar) // self.takes(piece))


@dataclass(frozen=True)
class Pattern:
    """One way to cut one bar: which bar, and how many of each piece."""

    bar: int
    counts: tuple[int, ...]


@dataclass(frozen=True)
class Plan:
    cuts: tuple[tuple[Pattern, int], ...]  # a pattern, and how many bars to cut that way
    missing: tuple[int, ...]  # how many of each piece the bars in stock were not enough for
    cost: int
    lowest: int | None = None  # no plan can cost less than this; None: not worked out in time

    @property
    def bars(self) -> int:
        return sum(times for _, times in self.cuts)

    @property
    def best(self) -> bool:
        """Is it certain that no cheaper plan exists?"""
        return not any(self.missing) and self.cost == self.lowest

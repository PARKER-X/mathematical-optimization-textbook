"""What the browser may send and what it gets back. Lengths are whole steps: 1/64 inch, or 0.1 mm."""
from typing import Annotated, Literal, Self

from pydantic import BaseModel, ConfigDict, Field, StringConstraints, model_validator

from optimization.job import Bar, Job, Piece, Plan

Name = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=100)]
Steps = Annotated[int, Field(ge=1, le=200_000, strict=True)]  # up to 260 feet, or 20 meters


class Strict(BaseModel):
    model_config = ConfigDict(extra="forbid")


class PieceIn(Strict):
    name: Name
    length: Steps
    quantity: int = Field(ge=1, le=5_000, strict=True)


class BarIn(Strict):
    name: Name
    length: Steps
    price: int = Field(ge=0, le=10_000_000, strict=True)  # in cents
    available: int | None = Field(default=None, ge=0, le=10_000, strict=True)


class JobIn(Strict):
    unit: Literal["in", "mm"]
    blade: int = Field(ge=0, le=1_000, strict=True)
    pieces: list[PieceIn] = Field(min_length=1, max_length=60)
    bars: list[BarIn] = Field(min_length=1, max_length=10)

    @model_validator(mode="after")
    def can_be_planned(self) -> Self:
        longest = max(bar.length for bar in self.bars)
        for piece in self.pieces:
            if piece.length > longest:
                raise ValueError(f"{piece.name} is longer than every bar")
        if sum(piece.quantity for piece in self.pieces) > 5_000:
            raise ValueError("more than 5,000 pieces in one list; please split it")
        return self

    def for_optimizer(self) -> Job:
        return Job(
            pieces=tuple(Piece(p.name, p.length, p.quantity) for p in self.pieces),
            bars=tuple(Bar(b.name, b.length, b.price, b.available) for b in self.bars),
            blade=self.blade,
        )


class CutListIn(Strict):
    name: Name
    job: JobIn
    version: int = 1  # the version that was changed, so that nobody overwrites what they have not seen


class CutOut(BaseModel):
    bar: int
    counts: list[int]
    times: int


class PlanOut(BaseModel):
    cuts: list[CutOut]
    missing: list[int]
    cost: int
    lowest: int | None
    best: bool
    by_hand: int | None  # the cost of cutting longest first, if that needs no more stock than there is

    @classmethod
    def of(cls, plan: Plan, by_hand: Plan) -> Self:
        return cls(
            cuts=[CutOut(bar=pattern.bar, counts=list(pattern.counts), times=times) for pattern, times in plan.cuts],
            missing=list(plan.missing),
            cost=plan.cost,
            lowest=plan.lowest,
            best=plan.best,
            by_hand=None if any(by_hand.missing) else by_hand.cost,
        )


class CutListOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    job: JobIn
    plan: PlanOut | None
    version: int


class CutListLine(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    updated_at: int


class Credentials(Strict):
    email: Annotated[str, StringConstraints(strip_whitespace=True, to_lower=True, max_length=254, pattern=r"^[^@\s]+@[^@\s]+\.[^@\s]+$")]
    password: str = Field(min_length=10, max_length=200)


class AccountOut(BaseModel):
    email: str
    paid: bool
    plans_left: int | None  # None: no limit

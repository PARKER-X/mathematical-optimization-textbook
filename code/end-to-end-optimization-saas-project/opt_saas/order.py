"""What a customer may send. Anything else is refused before it becomes a job."""
from typing import Annotated

from pydantic import BaseModel, ConfigDict, Field, model_validator

Name = Annotated[str, Field(min_length=1, max_length=60)]
Amount = Annotated[float, Field(ge=0, le=1e6)]


class Strict(BaseModel):
    model_config = ConfigDict(extra="forbid", allow_inf_nan=False)


class Product(Strict):
    profit: Amount
    hours: dict[Name, Amount]
    at_least: Amount = 0
    at_most: Amount | None = None


class Order(Strict):
    """One question: how many of each product to make in the hours we have."""

    available_hours: dict[Name, Amount] = Field(min_length=1, max_length=50)
    products: dict[Name, Product] = Field(min_length=1, max_length=500)
    whole_units: bool = False
    seconds: float = Field(default=30, gt=0, le=300)

    @model_validator(mode="after")
    def makes_sense(self):
        for name, product in self.products.items():
            unknown = product.hours.keys() - self.available_hours.keys()
            if unknown:
                raise ValueError(f"{name} needs hours of {sorted(unknown)}, which are not in available_hours")
            if product.at_most is None and not any(product.hours.values()):
                raise ValueError(f"{name} needs no hours and has no at_most, so there is no best plan")
        return self


if __name__ == "__main__":
    from apex import APEX

    print("accepted:", Order(**APEX).products["valve"])
    typo = {**APEX, "available_hours": {"machining": 100, "asembly": 80}}
    try:
        Order(**typo)
    except ValueError as refusal:
        print("refused: ", refusal.errors()[0]["msg"])

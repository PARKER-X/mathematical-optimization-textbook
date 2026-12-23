"""Everything that differs between your computer and the server comes from environment variables."""
import os
from dataclasses import dataclass


@dataclass(frozen=True)
class Settings:
    database_url: str
    local: bool  # a copy on your own computer, without https
    solve_seconds: float = 10
    free_plans: int = 20  # in 30 days


def read_settings(env=os.environ) -> Settings:
    url = env.get("DATABASE_URL")
    if url is None and "VERCEL" in env:
        raise RuntimeError("DATABASE_URL is not set. A file on the server would be lost with the next deployment.")
    return Settings(
        database_url=(url or "sqlite:///cutopt.db").replace("postgresql://", "postgresql+psycopg://", 1),
        local=url is None,
        solve_seconds=float(env.get("SOLVE_SECONDS", 10)),
        free_plans=int(env.get("FREE_PLANS", 20)),
    )

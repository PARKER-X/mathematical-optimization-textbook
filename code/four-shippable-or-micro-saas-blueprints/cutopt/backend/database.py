"""The four tables, and the connection to them. Times are seconds since 1970, in UTC."""
import time
import uuid

from sqlalchemy import JSON, BigInteger, Engine, ForeignKey, NullPool, String, create_engine
from sqlalchemy.orm import DeclarativeBase, Mapped, mapped_column

from backend.settings import Settings


def now() -> int:
    return int(time.time())


class Base(DeclarativeBase):
    type_annotation_map = {int: BigInteger, dict: JSON}


class Account(Base):
    __tablename__ = "accounts"
    id: Mapped[str] = mapped_column(String(32), primary_key=True, default=lambda: uuid.uuid4().hex)
    email: Mapped[str] = mapped_column(String(254), unique=True)
    password_hash: Mapped[str] = mapped_column(String(200))
    wrong_passwords: Mapped[int] = mapped_column(default=0)
    locked_until: Mapped[int] = mapped_column(default=0)
    paid_until: Mapped[int] = mapped_column(default=0)
    created_at: Mapped[int] = mapped_column(default=now)


class SignIn(Base):
    __tablename__ = "sign_ins"
    token_hash: Mapped[str] = mapped_column(String(64), primary_key=True)
    account_id: Mapped[str] = mapped_column(ForeignKey("accounts.id", ondelete="CASCADE"), index=True)
    expires_at: Mapped[int]


class CutList(Base):
    __tablename__ = "cut_lists"
    id: Mapped[str] = mapped_column(String(32), primary_key=True, default=lambda: uuid.uuid4().hex)
    account_id: Mapped[str] = mapped_column(ForeignKey("accounts.id", ondelete="CASCADE"), index=True)
    name: Mapped[str] = mapped_column(String(100))
    job: Mapped[dict]  # what the customer typed
    plan: Mapped[dict | None]  # the plan for exactly this job, or nothing
    version: Mapped[int] = mapped_column(default=1)  # goes up with every change of the job
    updated_at: Mapped[int] = mapped_column(default=now)


class PlanMade(Base):
    """One row for each plan. It counts what a customer uses, and shows us how the optimizer does."""

    __tablename__ = "plans_made"
    id: Mapped[str] = mapped_column(String(32), primary_key=True, default=lambda: uuid.uuid4().hex)
    account_id: Mapped[str] = mapped_column(ForeignKey("accounts.id", ondelete="CASCADE"), index=True)
    made_at: Mapped[int] = mapped_column(default=now, index=True)
    pieces: Mapped[int]
    cost: Mapped[int]
    lowest: Mapped[int | None]
    milliseconds: Mapped[int]


def connect(settings: Settings) -> Engine:
    if settings.local:
        engine = create_engine(settings.database_url)
        Base.metadata.create_all(engine)
        return engine
    # The database keeps a pool of its own, so each request opens a connection and gives it back.
    # Such a pool may hand every statement to a different connection, so nothing is prepared on one.
    return create_engine(settings.database_url, poolclass=NullPool, connect_args={"prepare_threshold": None})

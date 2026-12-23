"""Signing up, in and out, and finding out who sends a request."""
import hashlib
import hmac
import secrets
from typing import Annotated

from fastapi import APIRouter, Cookie, Depends, HTTPException, Request, Response
from sqlalchemy import delete, func, select, update
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from backend.database import Account, PlanMade, SignIn, now
from backend.shapes import AccountOut, Credentials

DAY = 24 * 60 * 60
WORK = 2**15  # how much work one guess at a password takes
router = APIRouter(prefix="/api")


def database(request: Request):
    with Session(request.app.state.engine) as db:
        yield db


Database = Annotated[Session, Depends(database)]


def hash_password(password: str, salt: bytes | None = None) -> str:
    """Slow on purpose: 32 MB and a noticeable moment for each guess."""
    salt = salt or secrets.token_bytes(16)
    key = hashlib.scrypt(password.encode(), salt=salt, n=WORK, r=8, p=3, maxmem=2**26, dklen=32)
    return f"{salt.hex()}${key.hex()}"


def is_password(password: str, saved: str) -> bool:
    salt = bytes.fromhex(saved.split("$")[0])
    return hmac.compare_digest(hash_password(password, salt), saved)


NOBODY = hash_password(secrets.token_hex())


def token_hash(token: str) -> str:
    return hashlib.sha256(token.encode()).hexdigest()


def start_session(db: Session, account_id: str, request: Request, response: Response) -> None:
    token = secrets.token_urlsafe(32)
    db.execute(delete(SignIn).where(SignIn.expires_at < now()))
    db.add(SignIn(token_hash=token_hash(token), account_id=account_id, expires_at=now() + 30 * DAY))
    db.commit()
    secure = not request.app.state.settings.local
    response.set_cookie("session", token, max_age=30 * DAY, httponly=True, secure=secure, samesite="lax")


def signed_in(db: Database, session: Annotated[str | None, Cookie()] = None) -> Account:
    account = session and db.scalar(
        select(Account)
        .join(SignIn, SignIn.account_id == Account.id)
        .where(SignIn.token_hash == token_hash(session), SignIn.expires_at > now())
    )
    if not account:
        raise HTTPException(401, "please sign in")
    return account


Customer = Annotated[Account, Depends(signed_in)]


def plans_left(db: Session, account: Account, free: int) -> int | None:
    if account.paid_until > now():
        return None
    since = now() - 30 * DAY
    made = select(func.count()).where(PlanMade.account_id == account.id, PlanMade.made_at > since)
    return max(0, free - db.scalar(made))


@router.post("/accounts", status_code=201)
def sign_up(who: Credentials, db: Database, request: Request, response: Response) -> None:
    account = Account(email=who.email, password_hash=hash_password(who.password))
    db.add(account)
    try:
        db.flush()
    except IntegrityError:
        raise HTTPException(409, "there is already an account with this email address")
    start_session(db, account.id, request, response)


@router.post("/session", status_code=204)
def sign_in(who: Credentials, db: Database, request: Request, response: Response) -> None:
    account = db.scalar(select(Account).where(Account.email == who.email))
    if account and account.locked_until > now():
        raise HTTPException(429, "too many wrong passwords; please try again in 15 minutes")
    # The same work for an unknown address, so that the time taken does not tell who has an account
    right = is_password(who.password, account.password_hash if account else NOBODY)
    if not account or not right:
        if account:
            wrong = account.wrong_passwords + 1
            lock = {"wrong_passwords": 0, "locked_until": now() + 15 * 60} if wrong >= 10 else {"wrong_passwords": wrong}
            db.execute(update(Account).where(Account.id == account.id).values(lock))
            db.commit()
        raise HTTPException(401, "wrong email address or password")
    account.wrong_passwords = 0
    start_session(db, account.id, request, response)


@router.get("/session")
def me(account: Customer, db: Database, request: Request) -> AccountOut:
    left = plans_left(db, account, request.app.state.settings.free_plans)
    return AccountOut(email=account.email, paid=left is None, plans_left=left)


@router.delete("/session", status_code=204)
def sign_out(db: Database, response: Response, session: Annotated[str | None, Cookie()] = None) -> None:
    if session:
        db.execute(delete(SignIn).where(SignIn.token_hash == token_hash(session)))
        db.commit()
    response.delete_cookie("session")

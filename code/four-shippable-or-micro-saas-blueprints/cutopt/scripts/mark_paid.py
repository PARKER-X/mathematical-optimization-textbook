"""An invoice was paid: python -m scripts.mark_paid anna@example.com 365"""
import sys

from sqlalchemy import create_engine, update
from sqlalchemy.orm import Session

from backend.accounts import DAY
from backend.database import Account, now
from backend.settings import read_settings

email, days = sys.argv[1].lower(), int(sys.argv[2])
with Session(create_engine(read_settings().database_url)) as db:
    done = db.execute(update(Account).where(Account.email == email).values(paid_until=now() + days * DAY))
    db.commit()
print(f"{email} has paid for {days} days" if done.rowcount else f"there is no account {email}")

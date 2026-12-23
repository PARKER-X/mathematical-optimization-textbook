"""Creates the tables that are not there yet. A direct connection is better for this than one from the pool."""
import os

from sqlalchemy import create_engine

from backend.database import Base
from backend.settings import read_settings

direct = os.environ.get("DATABASE_URL_UNPOOLED")
settings = read_settings({**os.environ, "DATABASE_URL": direct} if direct else os.environ)
engine = create_engine(settings.database_url)
Base.metadata.create_all(engine)
print("tables:", ", ".join(sorted(Base.metadata.tables)))

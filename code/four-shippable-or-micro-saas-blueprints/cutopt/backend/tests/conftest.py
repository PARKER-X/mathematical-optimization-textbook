import os

# backend.main makes the real application when it is imported. In tests, that one gets an empty database in memory.
os.environ["DATABASE_URL"] = "sqlite://"

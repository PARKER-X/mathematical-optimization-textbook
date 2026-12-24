"""Keys for customers. The table never contains a key that works."""
import hashlib
import secrets
import sqlite3

TABLE = """
CREATE TABLE IF NOT EXISTS keys (
    print     TEXT PRIMARY KEY,      -- a fingerprint of the key
    customer  TEXT NOT NULL,
    name      TEXT NOT NULL,         -- "office computer", for the customer
    shown     TEXT NOT NULL,         -- the first letters, to recognize it
    withdrawn INTEGER NOT NULL DEFAULT 0
)
"""


def fingerprint(key):
    return hashlib.sha256(key.encode()).hexdigest()


def create(db, customer, name):
    """Makes a key and returns it. This is the only time that anybody sees it."""
    key = "opt_" + secrets.token_urlsafe(32)
    db.execute("INSERT INTO keys (print, customer, name, shown) VALUES (?, ?, ?, ?)",
               (fingerprint(key), customer, name, key[:8]))
    return key


def who(db, key):
    """The customer with this key, or None."""
    found = db.execute("SELECT customer FROM keys WHERE print = ? AND withdrawn = 0", (fingerprint(key),)).fetchone()
    return found[0] if found else None


def withdraw(db, customer, shown):
    db.execute("UPDATE keys SET withdrawn = 1 WHERE customer = ? AND shown = ?", (customer, shown))


if __name__ == "__main__":
    db = sqlite3.connect(":memory:")
    db.execute(TABLE)
    office, laptop = create(db, "apex", "office"), create(db, "apex", "laptop")
    print("letters in a key:", len(office), "| the table has the key:",
          any(office in str(row) for row in db.execute("SELECT * FROM keys")))
    print("who has it:", who(db, office), "| a guess:", who(db, "opt_12345"))
    withdraw(db, "apex", laptop[:8])
    print("after the laptop was stolen:", who(db, laptop), "| office:", who(db, office))

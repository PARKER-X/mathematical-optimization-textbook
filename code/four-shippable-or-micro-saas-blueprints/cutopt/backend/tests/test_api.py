import os
from dataclasses import replace

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import update
from sqlalchemy.orm import Session

from backend import accounts, cut_lists
from backend.database import Account, Base, SignIn, now
from backend.main import create_app
from backend.settings import Settings, read_settings

TABLE = {
    "unit": "in",
    "blade": 8,
    "pieces": [{"name": "rail", "length": 39 * 64, "quantity": 2}, {"name": "leg", "length": 30 * 64, "quantity": 4}],
    "bars": [{"name": "bar", "length": 100 * 64, "price": 4000, "available": None}],
}
ANNA = {"email": "anna@example.com", "password": "a long password"}
BEN = {"email": "ben@example.com", "password": "another password"}


@pytest.fixture
def app(tmp_path, monkeypatch):
    monkeypatch.setattr(accounts, "WORK", 2**4)  # tests need no slow passwords
    # Set TEST_DATABASE_URL to an empty PostgreSQL database to test with the one that the server uses
    url = os.environ.get("TEST_DATABASE_URL")
    app = create_app(Settings(url or f"sqlite:///{tmp_path}/test.db", local=not url, solve_seconds=5, free_plans=3))
    Base.metadata.create_all(app.state.engine)
    yield app
    Base.metadata.drop_all(app.state.engine)
    app.state.engine.dispose()


def visitor(app, who=None) -> TestClient:
    client = TestClient(app, base_url="https://cutopt.test")
    if who:
        assert client.post("/api/accounts", json=who).status_code == 201
    return client


@pytest.fixture
def anna(app):
    return visitor(app, ANNA)


def new_list(client, job=TABLE) -> dict:
    reply = client.post("/api/cut-lists", json={"name": "Two tables", "job": job})
    assert reply.status_code == 201, reply.text
    return reply.json()


def test_from_list_to_plan(anna):
    made = new_list(anna)
    planned = anna.post(f"/api/cut-lists/{made['id']}/plan").json()
    assert planned["plan"]["cuts"] == [{"bar": 0, "counts": [1, 2], "times": 2}]
    assert planned["plan"]["cost"] == 8000 and planned["plan"]["by_hand"] == 12000 and planned["plan"]["best"]
    assert anna.get(f"/api/cut-lists/{made['id']}").json() == planned
    assert [line["name"] for line in anna.get("/api/cut-lists").json()] == ["Two tables"]


def test_nobody_gets_in_without_signing_in(app):
    for method, path in [("GET", "session"), ("GET", "cut-lists"), ("POST", "cut-lists"), ("POST", "cut-lists/x/plan")]:
        assert visitor(app).request(method, f"/api/{path}", json={}).status_code == 401


def test_nobody_touches_the_list_of_somebody_else(app, anna):
    made, ben = new_list(anna), visitor(app, BEN)
    path = f"/api/cut-lists/{made['id']}"
    assert ben.get(path).status_code == 404
    assert ben.put(path, json={"name": "mine", "job": TABLE, "version": 1}).status_code == 404
    assert ben.post(f"{path}/plan").status_code == 404
    ben.delete(path)
    assert ben.get("/api/cut-lists").json() == []
    assert anna.get(path).json() == made


def test_signing_in_and_out(app, anna):
    assert anna.get("/api/session").json() == {"email": "anna@example.com", "paid": False, "plans_left": 3}
    anna.delete("/api/session")
    assert anna.get("/api/session").status_code == 401
    assert anna.post("/api/session", json={**ANNA, "password": "not the password"}).status_code == 401
    assert anna.post("/api/session", json=BEN).status_code == 401
    assert anna.post("/api/session", json={**ANNA, "email": " Anna@Example.com "}).status_code == 204
    assert anna.get("/api/session").status_code == 200
    assert visitor(app).post("/api/accounts", json=ANNA).status_code == 409


def test_guessing_passwords_is_stopped(app, anna):
    guesser = visitor(app)
    for _ in range(10):
        assert guesser.post("/api/session", json={**ANNA, "password": "not the password"}).status_code == 401
    assert guesser.post("/api/session", json=ANNA).status_code == 429
    assert anna.get("/api/session").status_code == 200


def test_secrets_are_not_in_the_database(app, anna):
    with Session(app.state.engine) as db:
        assert ANNA["password"] not in db.query(Account).one().password_hash
        assert anna.cookies["session"] not in db.query(SignIn).one().token_hash


def test_a_session_ends(app, anna):
    with Session(app.state.engine) as db:
        db.execute(update(SignIn).values(expires_at=now() - 1))
        db.commit()
    assert anna.get("/api/session").status_code == 401


def test_a_changed_job_loses_its_plan(anna):
    made = new_list(anna)
    path = f"/api/cut-lists/{made['id']}"
    anna.post(f"{path}/plan")
    renamed = anna.put(path, json={"name": "For Friday", "job": TABLE, "version": 1}).json()
    assert renamed["name"] == "For Friday" and renamed["plan"] and renamed["version"] == 2
    assert anna.put(path, json={"name": "For Friday", "job": {**TABLE, "blade": 0}, "version": 2}).json()["plan"] is None


def test_two_windows(anna):
    path = f"/api/cut-lists/{new_list(anna)['id']}"
    assert anna.put(path, json={"name": "first", "job": TABLE, "version": 1}).status_code == 200
    assert anna.put(path, json={"name": "second", "job": TABLE, "version": 1}).status_code == 409
    assert anna.get(path).json()["name"] == "first"


def test_a_list_changed_while_it_is_planned(app, anna, monkeypatch):
    path = f"/api/cut-lists/{new_list(anna)['id']}"
    plan_it = cut_lists.make_plan

    def slow(job, seconds):
        assert anna.put(path, json={"name": "x", "job": {**TABLE, "blade": 0}, "version": 1}).status_code == 200
        return plan_it(job, seconds)

    monkeypatch.setattr(cut_lists, "make_plan", slow)
    assert anna.post(f"{path}/plan").status_code == 409
    assert anna.get(path).json()["plan"] is None


def test_free_plans_run_out(app, anna):
    path = f"/api/cut-lists/{new_list(anna)['id']}/plan"
    assert [anna.post(path).status_code for _ in range(4)] == [200, 200, 200, 402]
    with Session(app.state.engine) as db:
        db.execute(update(Account).values(paid_until=now() + 100))
        db.commit()
    assert anna.post(path).status_code == 200


@pytest.mark.parametrize(
    "change, message",
    [
        ({"pieces": [{"name": "mast", "length": 6401, "quantity": 1}]}, "mast is longer than every bar"),
        ({"pieces": []}, "job pieces: "),
        ({"pieces": [{"name": "leg", "length": 10.5, "quantity": 1}]}, "job pieces 1 length: "),
        ({"pieces": [{"name": "leg", "length": 10, "quantity": 5000}] * 2}, "more than 5,000 pieces"),
        ({"blade": -1}, "job blade: "),
        ({"color": "red"}, "job color: "),
    ],
)
def test_what_is_refused(anna, change, message):
    reply = anna.post("/api/cut-lists", json={"name": "x", "job": {**TABLE, **change}})
    assert reply.status_code == 422
    assert message in reply.json()["detail"]


def test_settings():
    assert read_settings({}).local
    server = read_settings({"DATABASE_URL": "postgresql://host/db", "VERCEL": "1"})
    assert server.database_url == "postgresql+psycopg://host/db" and not server.local
    with pytest.raises(RuntimeError):
        read_settings({"VERCEL": "1"})


def test_the_cookie_on_the_server(app):
    app.state.settings = replace(app.state.settings, local=False)
    reply = TestClient(app).post("/api/accounts", json=ANNA)
    cookie = reply.headers["set-cookie"].lower()
    assert "secure" in cookie and "httponly" in cookie and "samesite=lax" in cookie

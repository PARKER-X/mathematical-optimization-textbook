"""The web process. It keeps nothing in memory, so any copy of it can answer any request."""
import json
import os
import sqlite3

from fastapi import Depends, FastAPI, Header, HTTPException, Response
from fastapi.responses import JSONResponse

from jobs import Jobs, KeyReused
from order import Order


def create_app(path=None, customers=None):
    jobs = Jobs(path or os.environ["OPT_SAAS_DB"])
    customers = customers or json.loads(os.environ["OPT_SAAS_CUSTOMERS"])  # {"secret key": "customer"}
    app = FastAPI(title="opt_saas")

    def customer(x_api_key: str = Header()):
        if x_api_key not in customers:
            raise HTTPException(401, "unknown API key")
        return customers[x_api_key]

    @app.exception_handler(sqlite3.OperationalError)
    def database_away(request, error):
        return JSONResponse({"detail": "try again in a moment"}, 503, headers={"Retry-After": "5"})

    @app.post("/jobs", status_code=202)
    def submit(order: Order, response: Response, idempotency_key: str = Header(max_length=200), who=Depends(customer)):
        try:
            job = jobs.submit(who, idempotency_key, order.model_dump())
        except KeyReused:
            raise HTTPException(422, "this Idempotency-Key was used for a different order")
        response.headers["Location"] = f"/jobs/{job['id']}"
        return {"id": job["id"], "state": job["state"]}

    @app.get("/jobs/{id}")
    def read(id: str, who=Depends(customer)):
        job = jobs.read(who, id)
        if job is None:
            raise HTTPException(404, "no such job")
        answer = json.loads(job["answer_json"]) if job["answer_json"] else None
        problem = job["problem"] if job["state"] == "failed" else None
        return {"id": id, "state": job["state"], "attempt": job["attempt"], "answer": answer, "problem": problem}

    @app.get("/health")
    def health():
        return "ok"

    return app


if __name__ == "__main__":
    print("usage: uvicorn --factory web:create_app --workers 2")

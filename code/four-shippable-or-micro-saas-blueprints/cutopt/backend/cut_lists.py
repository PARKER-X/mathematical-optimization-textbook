"""The cut lists of one customer, and the plans for them."""
import time

from fastapi import APIRouter, HTTPException, Request
from sqlalchemy import delete, select, update
from sqlalchemy.orm import Session

from backend.accounts import Customer, Database, plans_left
from backend.database import CutList, PlanMade, now
from backend.shapes import CutListIn, CutListLine, CutListOut, JobIn, PlanOut
from optimization.by_hand import plan_by_hand
from optimization.planner import make_plan

router = APIRouter(prefix="/api/cut-lists")
CHANGED = "this list was changed in another window; please open it again"


def find(db: Session, account_id: str, id: str) -> CutList:
    """Asks for the customer as well as the list, so nobody ever sees the list of somebody else."""
    found = db.scalar(select(CutList).where(CutList.id == id, CutList.account_id == account_id))
    if found is None:
        raise HTTPException(404, "there is no such cut list")
    return found


@router.get("")
def lines(account: Customer, db: Database) -> list[CutListLine]:
    mine = select(CutList).where(CutList.account_id == account.id).order_by(CutList.updated_at.desc()).limit(200)
    return [CutListLine.model_validate(line) for line in db.scalars(mine)]


@router.post("", status_code=201)
def create(new: CutListIn, account: Customer, db: Database) -> CutListOut:
    cut_list = CutList(account_id=account.id, name=new.name, job=new.job.model_dump())
    db.add(cut_list)
    db.commit()
    return CutListOut.model_validate(cut_list)


@router.get("/{id}")
def read(id: str, account: Customer, db: Database) -> CutListOut:
    return CutListOut.model_validate(find(db, account.id, id))


@router.put("/{id}")
def change(id: str, new: CutListIn, account: Customer, db: Database) -> CutListOut:
    old = find(db, account.id, id)
    job = new.job.model_dump()
    done = db.execute(
        update(CutList)
        .where(CutList.id == id, CutList.version == new.version)
        .values(
            name=new.name,
            job=job,
            plan=old.plan if job == old.job else None,  # a plan belongs to one job
            version=new.version + 1,
            updated_at=now(),
        )
    )
    if done.rowcount == 0:
        raise HTTPException(409, CHANGED)
    db.commit()
    return CutListOut.model_validate(find(db, account.id, id))


@router.delete("/{id}", status_code=204)
def remove(id: str, account: Customer, db: Database) -> None:
    db.execute(delete(CutList).where(CutList.id == id, CutList.account_id == account.id))
    db.commit()


@router.post("/{id}/plan")
def plan(id: str, account: Customer, db: Database, request: Request) -> CutListOut:
    settings = request.app.state.settings
    if plans_left(db, account, settings.free_plans) == 0:
        raise HTTPException(402, "you have used your free plans for these 30 days")
    cut_list = find(db, account.id, id)
    account_id, version = account.id, cut_list.version
    job = JobIn.model_validate(cut_list.job).for_optimizer()
    db.close()  # the optimizer needs seconds, and nobody should hold a connection that long

    start = time.monotonic()
    best = make_plan(job, settings.solve_seconds)
    milliseconds = round(1000 * (time.monotonic() - start))

    answer = PlanOut.of(best, plan_by_hand(job)).model_dump()
    done = db.execute(update(CutList).where(CutList.id == id, CutList.version == version).values(plan=answer))
    if done.rowcount == 0:
        raise HTTPException(409, CHANGED)
    count = sum(piece.quantity for piece in job.pieces)
    db.add(PlanMade(account_id=account_id, pieces=count, cost=best.cost, lowest=best.lowest, milliseconds=milliseconds))
    db.commit()
    return CutListOut.model_validate(find(db, account_id, id))

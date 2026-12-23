# CutOpt

Type in the pieces you need and the bars you have. Get the cutting plan that costs the least.

## Run it on your computer

You need Python 3.12 or newer, [uv](https://docs.astral.sh/uv/) and Node.js 22.18 or newer.

    uv sync
    uv run uvicorn backend.main:app --reload

In a second terminal:

    cd frontend
    npm install
    npm run dev

Open the address that Vite prints. The first two commands also write `uv.lock` and `package-lock.json`. Commit both,
so that the server installs the same versions as you.

## Test it

    uv run pytest
    cd frontend && npm test && npm run build

## Where things are

- `optimization/` turns a job into a plan. It knows nothing about the web, accounts or databases.
- `backend/` holds accounts and cut lists, and calls the optimizer.
- `frontend/` is what customers see.
- `docs/decisions.md` says why it is built this way.

"""The web application: the API under /api, and the built React app for every other address."""
from pathlib import Path

from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse

from backend import accounts, cut_lists
from backend.database import connect
from backend.settings import Settings, read_settings

BUILT = Path("frontend/dist")


def create_app(settings: Settings) -> FastAPI:
    app = FastAPI(title="CutOpt", docs_url="/api/docs", openapi_url="/api/openapi.json", redoc_url=None)
    app.state.settings = settings
    app.state.engine = connect(settings)
    app.include_router(accounts.router)
    app.include_router(cut_lists.router)

    @app.exception_handler(RequestValidationError)
    def not_valid(request: Request, error: RequestValidationError) -> JSONResponse:
        """One sentence, like every other refusal, instead of a list of technical details."""
        first = error.errors()[0]
        place = " ".join(str(part + 1 if isinstance(part, int) else part) for part in first["loc"][1:])
        message = first["msg"].removeprefix("Value error, ")
        return JSONResponse({"detail": f"{place}: {message}" if place not in ("", "job") else message}, 422)

    @app.get("/api/health")
    def health() -> str:
        return "ok"

    if BUILT.exists():
        app.frontend("/", directory=BUILT)
    return app


app = create_app(read_settings())

import logging
import sys
from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse
from pathlib import Path

from backend.db import init_db
from backend.loader import load_data
from backend.routers import consumption, workshop
from backend.routers import profile, prices, grid_signal, emissions, events
from backend.state import state

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s %(name)s %(levelname)s %(message)s",
    datefmt="%H:%M:%S",
    stream=sys.stdout,
    force=True,
)


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Startup: init DB and load consumption data
    init_db()
    state["zaehlpunkt"] = load_data()
    yield
    # Shutdown: nothing to clean up


app = FastAPI(title="MeinEnergie", lifespan=lifespan)
app.include_router(consumption.router)
app.include_router(workshop.router)  # Dynatrace workshop — remove after
app.include_router(profile.router)
app.include_router(prices.router)
app.include_router(grid_signal.router)
app.include_router(emissions.router)
app.include_router(events.router)

# Serve frontend static files
frontend_path = Path(__file__).parent.parent / "frontend"
app.mount("/static", StaticFiles(directory=frontend_path), name="static")


@app.get("/")
def root():
    return FileResponse(frontend_path / "index.html")


@app.get("/health")
def health():
    return {"status": "ok", "zaehlpunkt": state.get("zaehlpunkt")}

import logging
from contextlib import asynccontextmanager

from fastapi import FastAPI, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from fastapi.staticfiles import StaticFiles

from .config import get_settings
from .database import SessionLocal, engine, init_database
from .engines.manager import emulator_manager
from .events import event_bus
from .routers import consoles, emulator, games, settings
from .seed import seed_catalog


logging.basicConfig(level=getattr(logging, get_settings().log_level.upper(), logging.INFO))
logger = logging.getLogger(__name__)


@asynccontextmanager
async def lifespan(_application: FastAPI):
    settings = get_settings()
    await init_database()
    async with SessionLocal() as session:
        await seed_catalog(session)
        await session.commit()
    logger.info("W3Labs-Emulator backend iniciado em http://%s:%s", settings.host, settings.port)
    try:
        yield
    finally:
        await emulator_manager.stop()
        await engine.dispose()


app = FastAPI(
    title="W3Labs-Emulator API",
    version="1.0.0",
    description="Backend local do hub multissistema W3Labs-Emulator.",
    lifespan=lifespan,
)
app.add_middleware(
    CORSMiddleware,
    allow_origins=get_settings().cors_origins,
    allow_credentials=True,
    allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE"],
    allow_headers=["Content-Type", "Authorization"],
)
app.include_router(games.router)
app.include_router(consoles.router)
app.include_router(settings.router)
app.include_router(emulator.router)

cache_directory = get_settings().cache_dir
saves_directory = get_settings().saves_dir
cache_directory.mkdir(parents=True, exist_ok=True)
saves_directory.mkdir(parents=True, exist_ok=True)
app.mount("/cache", StaticFiles(directory=cache_directory), name="cache")
app.mount("/saves", StaticFiles(directory=saves_directory), name="saves")


@app.get("/api/health", tags=["system"])
async def health() -> dict:
    return {
        "status": "ok",
        "app": "W3Labs-Emulator",
        "version": "1.0.0",
        "data_dir": str(get_settings().data_dir),
    }


@app.exception_handler(Exception)
async def unhandled_exception(_request, error: Exception) -> JSONResponse:
    logger.exception("Erro não tratado: %s", error)
    return JSONResponse(status_code=500, content={"detail": "Erro interno do servidor."})


@app.websocket("/ws")
async def websocket_endpoint(websocket: WebSocket) -> None:
    await event_bus.connect(websocket)
    try:
        while True:
            await websocket.receive_text()
    except WebSocketDisconnect:
        pass
    except Exception:
        pass
    finally:
        await event_bus.disconnect(websocket)

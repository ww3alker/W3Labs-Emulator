from fastapi import APIRouter, Depends, HTTPException, WebSocket, WebSocketDisconnect
from sqlalchemy.ext.asyncio import AsyncSession

from ..database import get_session
from ..engines.base import EmulatorError
from ..engines.manager import emulator_manager
from ..events import event_bus
from ..schemas import EmulatorActionRequest, LaunchRequest


router = APIRouter(prefix="/api/emulator", tags=["emulator"])


@router.get("/status")
async def status() -> dict:
    return emulator_manager.status()


@router.post("/launch")
async def launch(payload: LaunchRequest) -> dict:
    try:
        return await emulator_manager.launch(
            payload.game_id,
            {"resolution": payload.resolution, "shader": payload.shader, "fullscreen": payload.fullscreen},
        )
    except EmulatorError as error:
        raise HTTPException(status_code=409, detail=str(error)) from error


@router.post("/action")
async def action(payload: EmulatorActionRequest) -> dict:
    try:
        return await emulator_manager.action(payload.action, payload.slot)
    except EmulatorError as error:
        raise HTTPException(status_code=409, detail=str(error)) from error


@router.websocket("/ws")
async def websocket(websocket: WebSocket) -> None:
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

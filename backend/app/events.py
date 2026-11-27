import asyncio
import json
import logging
from datetime import datetime, timezone
from typing import Any

from fastapi import WebSocket


logger = logging.getLogger(__name__)


class EventBus:
    def __init__(self) -> None:
        self._clients: set[WebSocket] = set()
        self._lock = asyncio.Lock()

    async def connect(self, websocket: WebSocket) -> None:
        await websocket.accept()
        async with self._lock:
            self._clients.add(websocket)
        await websocket.send_text(
            json.dumps(
                {
                    "type": "connected",
                    "data": {"message": "Conectado ao W3Labs-Emulator", "server_time": datetime.now(timezone.utc).isoformat()},
                    "timestamp": datetime.now(timezone.utc).isoformat(),
                },
                ensure_ascii=False,
            )
        )

    async def disconnect(self, websocket: WebSocket) -> None:
        async with self._lock:
            self._clients.discard(websocket)

    async def publish(self, event_type: str, data: dict[str, Any]) -> None:
        payload = json.dumps(
            {"type": event_type, "data": data, "timestamp": datetime.now(timezone.utc).isoformat()},
            ensure_ascii=False,
        )
        async with self._lock:
            clients = list(self._clients)
        if not clients:
            return
        disconnected: list[WebSocket] = []
        for websocket in clients:
            try:
                await websocket.send_text(payload)
            except Exception:
                disconnected.append(websocket)
        if disconnected:
            async with self._lock:
                for websocket in disconnected:
                    self._clients.discard(websocket)


event_bus = EventBus()

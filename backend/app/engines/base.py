import asyncio
from abc import ABC, abstractmethod
from pathlib import Path
from typing import Any


class EmulatorError(RuntimeError):
    pass


class EmulatorUnavailable(EmulatorError):
    pass


class DriverCapabilityError(EmulatorError):
    pass


class EmulatorDriver(ABC):
    name = "base"

    @abstractmethod
    async def launch(self, game_path: Path, options: dict[str, Any]) -> None:
        raise NotImplementedError

    @abstractmethod
    async def wait(self) -> None:
        raise NotImplementedError

    @abstractmethod
    async def stop(self) -> None:
        raise NotImplementedError

    @abstractmethod
    async def save_state(self, path: Path, slot: int) -> Path:
        raise NotImplementedError

    @abstractmethod
    async def load_state(self, path: Path, slot: int) -> None:
        raise NotImplementedError

    async def restart(self) -> None:
        raise DriverCapabilityError("Reinício não é suportado por este driver")

    async def toggle_fullscreen(self) -> bool:
        raise DriverCapabilityError("Tela cheia não é suportada por este driver")

    async def screenshot(self, path: Path) -> Path:
        raise DriverCapabilityError("Captura de tela não é suportada por este driver")

    def telemetry(self) -> dict[str, Any]:
        return {"status": "running", "fps": 0, "driver": self.name}

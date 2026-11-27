import asyncio
import logging
import os
import shlex
import socket
from pathlib import Path
from typing import Any

from .base import DriverCapabilityError, EmulatorDriver, EmulatorUnavailable


logger = logging.getLogger(__name__)


async def capture_screen(path: Path) -> Path:
    try:
        import mss
        from PIL import Image

        path.parent.mkdir(parents=True, exist_ok=True)

        def capture() -> None:
            with mss.mss() as screen:
                monitor = screen.monitors[0]
                shot = screen.grab(monitor)
                image = Image.frombytes("RGB", shot.size, shot.rgb)
                image.save(path, "PNG", optimize=True)

        await asyncio.to_thread(capture)
        return path
    except Exception as error:
        raise EmulatorUnavailable("Instale a dependência mss para capturar a tela.") from error


class StandaloneDriver(EmulatorDriver):
    name = "standalone"

    def __init__(self, executable: Path, args_template: str) -> None:
        self.executable = executable
        self.args_template = args_template
        self._process: asyncio.subprocess.Process | None = None
        self._game_path: Path | None = None
        self._options: dict[str, Any] = {}
        self._stopped = asyncio.Event()

    async def launch(self, game_path: Path, options: dict[str, Any]) -> None:
        self._game_path = game_path
        self._options = options
        self._stopped.clear()
        command = self.args_template.replace("{game_path}", f'"{game_path}"')
        arguments = shlex.split(command, posix=True)
        if options.get("fullscreen") and not any("fullscreen" in argument.lower() for argument in arguments):
            arguments.append("--fullscreen")
        logger.info("Iniciando %s: %s", self.executable, arguments)
        try:
            self._process = await asyncio.create_subprocess_exec(
                str(self.executable),
                *arguments,
                cwd=str(self.executable.parent),
                stdin=asyncio.subprocess.DEVNULL,
                stdout=asyncio.subprocess.DEVNULL,
                stderr=asyncio.subprocess.DEVNULL,
            )
        except OSError as error:
            raise EmulatorUnavailable(f"Não foi possível iniciar {self.executable.name}: {error}") from error

    async def wait(self) -> None:
        if self._process:
            await self._process.wait()
        self._stopped.set()

    async def stop(self) -> None:
        process = self._process
        if process and process.returncode is None:
            process.terminate()
            try:
                await asyncio.wait_for(process.wait(), timeout=5)
            except asyncio.TimeoutError:
                process.kill()
                await process.wait()
        self._stopped.set()

    async def save_state(self, path: Path, slot: int) -> Path:
        raise DriverCapabilityError("Save States não está disponível neste emulador standalone.")

    async def load_state(self, path: Path, slot: int) -> None:
        raise DriverCapabilityError("Save States não está disponível neste emulador standalone.")

    async def restart(self) -> None:
        if not self._game_path:
            raise DriverCapabilityError("Nenhum jogo está em execução.")
        await self.stop()
        await self.launch(self._game_path, self._options)

    async def toggle_fullscreen(self) -> bool:
        return bool(self._options.get("fullscreen", True))

    async def screenshot(self, path: Path) -> Path:
        return await capture_screen(path)

    def telemetry(self) -> dict[str, Any]:
        return {
            "status": "running" if self._process and self._process.returncode is None else "stopped",
            "fps": 0,
            "driver": self.name,
            "executable": self.executable.name,
            "pid": self._process.pid if self._process else None,
        }


class RetroArchCliDriver(EmulatorDriver):
    name = "RetroArch CLI"

    def __init__(self, executable: Path, core_path: Path, command_host: str = "127.0.0.1", command_port: int = 55435) -> None:
        self.executable = executable
        self.core_path = core_path
        self.command_host = command_host
        self.command_port = command_port
        self._process: asyncio.subprocess.Process | None = None
        self._game_path: Path | None = None
        self._options: dict[str, Any] = {}

    async def launch(self, game_path: Path, options: dict[str, Any]) -> None:
        self._game_path = game_path
        self._options = options
        arguments = [str(self.executable), "-L", str(self.core_path), str(game_path)]
        if options.get("fullscreen", True):
            arguments.append("--fullscreen")
        try:
            self._process = await asyncio.create_subprocess_exec(
                *arguments,
                cwd=str(self.executable.parent),
                stdin=asyncio.subprocess.DEVNULL,
                stdout=asyncio.subprocess.DEVNULL,
                stderr=asyncio.subprocess.DEVNULL,
            )
        except OSError as error:
            raise EmulatorUnavailable(f"Não foi possível iniciar o RetroArch: {error}") from error

    async def wait(self) -> None:
        if self._process:
            await self._process.wait()

    async def stop(self) -> None:
        if self._process and self._process.returncode is None:
            await self._send_command("QUIT")
            try:
                await asyncio.wait_for(self._process.wait(), timeout=4)
            except asyncio.TimeoutError:
                self._process.terminate()
                try:
                    await asyncio.wait_for(self._process.wait(), timeout=3)
                except asyncio.TimeoutError:
                    self._process.kill()
                    await self._process.wait()

    async def save_state(self, path: Path, slot: int) -> Path:
        await self._send_command(f"SAVE_STATE_SLOT {slot - 1}")
        await asyncio.sleep(0.5)
        path.parent.mkdir(parents=True, exist_ok=True)
        path.touch()
        return path

    async def load_state(self, path: Path, slot: int) -> None:
        await self._send_command(f"LOAD_STATE_SLOT {slot - 1}")

    async def restart(self) -> None:
        await self._send_command("RESET")

    async def toggle_fullscreen(self) -> bool:
        await self._send_command("TOGGLE_FULLSCREEN")
        return True

    async def screenshot(self, path: Path) -> Path:
        await self._send_command("SCREENSHOT")
        return await capture_screen(path)

    async def _send_command(self, command: str) -> None:
        try:
            payload = f"{command}\n".encode("ascii")
            await asyncio.to_thread(self._send_udp, payload)
        except OSError as error:
            raise DriverCapabilityError(
                "Ative network_cmd_enable no RetroArch para usar o menu rápido."
            ) from error

    def _send_udp(self, payload: bytes) -> None:
        with socket.socket(socket.AF_INET, socket.SOCK_DGRAM) as client:
            client.sendto(payload, (self.command_host, self.command_port))

    def telemetry(self) -> dict[str, Any]:
        return {
            "status": "running" if self._process and self._process.returncode is None else "stopped",
            "fps": 0,
            "driver": self.name,
            "pid": self._process.pid if self._process else None,
        }

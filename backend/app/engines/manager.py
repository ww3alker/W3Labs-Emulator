import asyncio
import logging
import platform
import shutil
import time
from dataclasses import dataclass
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

from sqlalchemy import select

from ..config import get_settings
from ..database import SessionLocal, get_setting
from ..events import event_bus
from ..models import Console, Game, SaveState
from ..services.bios_checker import console_status, resolve_core_path, resolve_executable
from ..services.input import GamepadWatcher, publish_quick_menu
from .base import DriverCapabilityError, EmulatorDriver, EmulatorError, EmulatorUnavailable
from .libretro import LibretroDriver
from .standalone import RetroArchCliDriver, StandaloneDriver


logger = logging.getLogger(__name__)


@dataclass
class ActiveSession:
    game_id: int
    title: str
    console_slug: str
    driver: EmulatorDriver
    started_monotonic: float
    options: dict[str, Any]
    telemetry_task: asyncio.Task | None = None
    watch_task: asyncio.Task | None = None
    gamepad: GamepadWatcher | None = None


class EmulatorManager:
    def __init__(self) -> None:
        self.active: ActiveSession | None = None
        self._lock = asyncio.Lock()

    async def launch(self, game_id: int, options: dict[str, Any]) -> dict[str, Any]:
        async with self._lock:
            if self.active:
                raise EmulatorError("Já existe uma emulação em andamento.")
            async with SessionLocal() as session:
                result = await session.execute(select(Game, Console).join(Console, Game.console_id == Console.id).where(Game.id == game_id))
                row = result.first()
                if not row:
                    raise EmulatorError("Jogo não encontrado.")
                game, console = row
                game_path = Path(game.file_path).expanduser()
                if not game_path.exists():
                    raise EmulatorUnavailable("O arquivo da ROM não foi encontrado. Atualize a biblioteca.")
                status = await console_status(session, console, 0)
                if status.bios_required and not status.bios_ready:
                    missing = ", ".join(item.filename for item in status.bios_files if not item.exists or item.hash_ok is False)
                    raise EmulatorUnavailable(f"BIOS ausente ou inválida: {missing}")
                mode = str(await get_setting(session, "emulation.libretro_mode", "auto"))
                mapping = await get_setting(session, "controller.mapping", {})
                deadzone = float(await get_setting(session, "controller.deadzone", 0.18))
                core_options = await get_setting(session, "emulation.core_options", {})
                retroarch = await get_setting(session, "paths.retroarch")
                if console.slug == "ps2":
                    pcsx2 = await get_setting(session, "paths.pcsx2")
                    if pcsx2 and mode == "standalone":
                        executable = resolve_executable(console, pcsx2)
                        if not executable:
                            raise EmulatorUnavailable("Executável do PCSX2 não encontrado.")
                        driver: EmulatorDriver = StandaloneDriver(executable, "--nogui --fullscreen {game_path}")
                    else:
                        driver = await self._libretro_driver(session, console, game, mapping, core_options, retroarch, mode)
                elif status.engine == "standalone":
                    executable = resolve_executable(console)
                    if not executable:
                        setting_key = {"ps3": "paths.rpcs3", "xbox": "paths.xemu", "xbox360": "paths.xenia", "switch": "paths.ryujinx"}[console.slug]
                        raise EmulatorUnavailable(f"Configure o executável em {setting_key}.")
                    driver = StandaloneDriver(executable, console.launch_args_template)
                else:
                    driver = await self._libretro_driver(session, console, game, mapping, core_options, retroarch, mode)
                game.last_played_at = datetime.now(timezone.utc)
                await session.commit()
                title = game.title
            try:
                await driver.launch(game_path, options)
            except Exception:
                await driver.stop()
                raise
            session_state = ActiveSession(
                game_id=game_id,
                title=title,
                console_slug=console.slug,
                driver=driver,
                started_monotonic=time.monotonic(),
                options=options,
                gamepad=GamepadWatcher(lambda: publish_quick_menu(game_id), deadzone),
            )
            self.active = session_state
            session_state.gamepad.start()
            session_state.telemetry_task = asyncio.create_task(self._telemetry_loop(session_state))
            session_state.watch_task = asyncio.create_task(self._watch(session_state))
            await event_bus.publish("emulator.started", {"game_id": game_id, "title": title, "driver": driver.name})
            return {"status": "running", "game_id": game_id, "title": title, "driver": driver.name}

    async def _libretro_driver(
        self,
        session,
        console: Console,
        game: Game,
        mapping: dict[str, Any],
        core_options: dict[str, str],
        retroarch: str | None,
        mode: str,
    ) -> EmulatorDriver:
        core_path = resolve_core_path(console, await get_setting(session, "paths.cores_root"))
        if game.custom_core_override:
            override = Path(game.custom_core_override).expanduser()
            if override.is_file():
                core_path = override
        if mode == "retroarch" or (mode == "auto" and retroarch and not core_path):
            executable = self._retroarch_executable(retroarch)
            core_path = self._retroarch_core(console, core_path, retroarch)
            if executable and core_path:
                return RetroArchCliDriver(executable, core_path)
        if not core_path:
            raise EmulatorUnavailable(
                f"Nenhum core Libretro encontrado para {console.name}. Coloque o binário em cores/ ou configure o RetroArch."
            )
        return LibretroDriver(
            core_path=core_path,
            system_directory=get_settings().bios_dir,
            save_directory=get_settings().saves_dir / "libretro" / console.slug,
            core_options=core_options,
            mapping=mapping,
        )

    @staticmethod
    def _retroarch_executable(setting_value: str | None) -> Path | None:
        candidates: list[Path] = []
        if setting_value:
            candidates.append(Path(setting_value).expanduser())
        located = shutil.which("retroarch") or shutil.which("retroarch.exe")
        if located:
            candidates.append(Path(located))
        candidates.append(get_settings().cores_dir / ("retroarch.exe" if platform.system() == "Windows" else "retroarch"))
        return next((path for path in candidates if path.is_file()), None)

    @staticmethod
    def _retroarch_core(console: Console, resolved: Path | None, retroarch: str | None) -> Path | None:
        if resolved and resolved.is_file():
            return resolved
        from ..catalog import CONSOLE_DEFINITIONS

        extension = ".dll" if platform.system() == "Windows" else ".so"
        directories = [get_settings().cores_dir]
        if retroarch:
            executable_directory = Path(retroarch).expanduser().parent
            directories.extend((executable_directory / "cores", executable_directory))
        for directory in directories:
            for core_name in CONSOLE_DEFINITIONS[console.slug].core_candidates:
                for filename in (f"{core_name}{extension}", f"{core_name}_libretro{extension}"):
                    candidate = directory / filename
                    if candidate.is_file():
                        return candidate
        return None

    async def _watch(self, active: ActiveSession) -> None:
        try:
            await active.driver.wait()
        except Exception:
            logger.exception("Falha ao monitorar o emulador")
        if self.active is active:
            await self.stop()

    async def _telemetry_loop(self, active: ActiveSession) -> None:
        while self.active is active:
            payload = active.driver.telemetry()
            payload.update(
                {
                    "game_id": active.game_id,
                    "title": active.title,
                    "console": active.console_slug,
                    "elapsed_seconds": int(time.monotonic() - active.started_monotonic),
                }
            )
            await event_bus.publish("emulator.telemetry", payload)
            await asyncio.sleep(1)

    async def action(self, action: str, slot: int = 1) -> dict[str, Any]:
        async with self._lock:
            active = self.active
            if not active:
                raise EmulatorError("Nenhuma emulação está ativa.")
            settings = get_settings()
            state_directory = settings.saves_dir / "states" / str(active.game_id)
            state_path = state_directory / f"slot_{slot:02d}.state"
            screenshot_path = state_directory / f"slot_{slot:02d}.png"
            if action == "save":
                saved_path = await active.driver.save_state(state_path, slot)
                try:
                    await active.driver.screenshot(screenshot_path)
                except Exception:
                    logger.warning("Estado salvo sem captura de tela", exc_info=True)
                async with SessionLocal() as session:
                    save_state = await session.scalar(
                        select(SaveState).where(SaveState.game_id == active.game_id, SaveState.slot_number == slot)
                    )
                    if save_state:
                        save_state.state_file_path = str(saved_path)
                        save_state.screenshot_path = str(screenshot_path) if screenshot_path.is_file() else None
                        save_state.created_at = datetime.now(timezone.utc)
                    else:
                        session.add(
                            SaveState(
                                game_id=active.game_id,
                                slot_number=slot,
                                state_file_path=str(saved_path),
                                screenshot_path=str(screenshot_path) if screenshot_path.is_file() else None,
                                created_at=datetime.now(timezone.utc),
                            )
                        )
                    await session.commit()
                await event_bus.publish("emulator.state_saved", {"game_id": active.game_id, "slot": slot})
                return {"status": "saved", "slot": slot}
            if action == "load":
                async with SessionLocal() as session:
                    save_state = await session.scalar(
                        select(SaveState).where(SaveState.game_id == active.game_id, SaveState.slot_number == slot)
                    )
                    if not save_state:
                        raise DriverCapabilityError("Este slot ainda não possui um Save State.")
                    path = Path(save_state.state_file_path)
                await active.driver.load_state(path, slot)
                await event_bus.publish("emulator.state_loaded", {"game_id": active.game_id, "slot": slot})
                return {"status": "loaded", "slot": slot}
            if action == "restart":
                await active.driver.restart()
            elif action == "fullscreen":
                fullscreen = await active.driver.toggle_fullscreen()
                await event_bus.publish("emulator.fullscreen", {"fullscreen": fullscreen})
                return {"status": "running", "fullscreen": fullscreen}
            elif action == "screenshot":
                path = settings.saves_dir / "screenshots" / str(active.game_id) / f"{int(time.time())}.png"
                saved = await active.driver.screenshot(path)
                return {"status": "captured", "path": str(saved)}
            elif action == "stop":
                await self.stop()
                return {"status": "stopped"}
            else:
                raise EmulatorError("Ação de emulação inválida.")
            await event_bus.publish("emulator.action", {"game_id": active.game_id, "action": action})
            return {"status": "running", "action": action}

    async def stop(self) -> bool:
        async with self._lock:
            active = self.active
            if not active:
                return False
            self.active = None
            if active.gamepad:
                active.gamepad.stop()
            for task in (active.telemetry_task,):
                if task:
                    task.cancel()
            try:
                await active.driver.stop()
            except Exception:
                logger.exception("Falha ao encerrar o emulador", exc_info=True)
            if active.watch_task and active.watch_task is not asyncio.current_task():
                active.watch_task.cancel()
            elapsed = max(0, int(time.monotonic() - active.started_monotonic))
            async with SessionLocal() as session:
                game = await session.get(Game, active.game_id)
                if game:
                    game.playtime_seconds += elapsed
                    await session.commit()
            await event_bus.publish(
                "emulator.stopped", {"game_id": active.game_id, "elapsed_seconds": elapsed, "status": "stopped"}
            )
            return True

    def status(self) -> dict[str, Any]:
        if not self.active:
            return {"active": False}
        return {
            "active": True,
            "game_id": self.active.game_id,
            "title": self.active.title,
            "console": self.active.console_slug,
            "elapsed_seconds": int(time.monotonic() - self.active.started_monotonic),
            **self.active.driver.telemetry(),
        }


emulator_manager = EmulatorManager()

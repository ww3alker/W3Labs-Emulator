import asyncio
import logging
from dataclasses import dataclass
from pathlib import Path

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from ..catalog import CONSOLE_DEFINITIONS
from ..config import get_settings
from ..database import SessionLocal, get_setting
from ..events import event_bus
from ..models import Console, Game
from .bios_checker import md5_file
from .normalizer import clean_game_title, find_disc_title
from .wikipedia import metadata_service


logger = logging.getLogger(__name__)


@dataclass
class ScanProgress:
    running: bool = False
    console_id: int | None = None
    console_name: str = ""
    current_file: str = ""
    processed: int = 0
    total: int = 0
    added: int = 0
    updated: int = 0
    skipped: int = 0
    errors: int = 0
    message: str = ""

    def as_dict(self) -> dict:
        return {
            "running": self.running,
            "console_id": self.console_id,
            "console_name": self.console_name,
            "current_file": self.current_file,
            "processed": self.processed,
            "total": self.total,
            "added": self.added,
            "updated": self.updated,
            "skipped": self.skipped,
            "errors": self.errors,
            "message": self.message,
        }


class RomScannerService:
    def __init__(self) -> None:
        self.progress = ScanProgress()
        self._task: asyncio.Task | None = None

    def start(self, console_id: int | None, enrich: bool, force_hash: bool) -> bool:
        if self.progress.running:
            return False
        self.progress = ScanProgress(running=True, console_id=console_id, message="Preparando biblioteca")
        self._task = asyncio.create_task(self._run(console_id, enrich, force_hash))
        return True

    async def _run(self, console_id: int | None, enrich: bool, force_hash: bool) -> None:
        try:
            async with SessionLocal() as session:
                statement = select(Console).order_by(Console.id)
                if console_id:
                    statement = statement.where(Console.id == console_id)
                consoles = list((await session.scalars(statement)).all())
            for console in consoles:
                definition = CONSOLE_DEFINITIONS[console.slug]
                directory = Path(console.rom_directory).expanduser()
                self.progress.console_name = console.name
                self.progress.message = f"Procurando arquivos em {directory}"
                await event_bus.publish("scan.progress", self.progress.as_dict())
                if not directory.is_dir():
                    self.progress.skipped += 1
                    self.progress.message = f"Pasta não encontrada: {directory}"
                    await event_bus.publish("scan.progress", self.progress.as_dict())
                    continue
                files = await asyncio.to_thread(self._discover_files, directory, definition.extensions, console.slug)
                self.progress.total += len(files)
                self.progress.message = f"{len(files)} arquivos encontrados em {console.name}"
                await event_bus.publish("scan.progress", self.progress.as_dict())
                semaphore = asyncio.Semaphore(3)
                tasks = [
                    self._process_file(console.id, path, enrich, force_hash, semaphore)
                    for path in files
                ]
                if tasks:
                    await asyncio.gather(*tasks)
            self.progress.message = "Biblioteca atualizada"
        except asyncio.CancelledError:
            self.progress.message = "Verificação cancelada"
            raise
        except Exception:
            logger.exception("Falha durante a verificação de ROMs")
            self.progress.errors += 1
            self.progress.message = "Falha ao verificar a biblioteca. Consulte os logs."
        finally:
            self.progress.running = False
            await event_bus.publish("scan.completed", self.progress.as_dict())

    @staticmethod
    def _discover_files(directory: Path, extensions: tuple[str, ...], slug: str) -> list[Path]:
        allowed = set(extensions)
        discovered: list[Path] = []
        if slug == "ps3":
            for eboot in directory.rglob("EBOOT.BIN"):
                if eboot.parent.name.upper() == "PS3_GAME":
                    discovered.append(eboot)
        for path in directory.rglob("*"):
            if not path.is_file() or path.suffix.lower() not in allowed:
                continue
            if slug == "ps3" and path.name.upper() == "EBOOT.BIN":
                continue
            if path.suffix.lower() == ".bin":
                cue = path.with_suffix(".cue")
                if cue.is_file():
                    discovered.append(cue)
                    continue
            discovered.append(path)
        return sorted(set(discovered), key=lambda item: str(item).lower())

    async def _process_file(
        self,
        console_id: int,
        path: Path,
        enrich: bool,
        force_hash: bool,
        semaphore: asyncio.Semaphore,
    ) -> None:
        async with semaphore:
            try:
                resolved_path = path.resolve()
                display_title = clean_game_title(find_disc_title(resolved_path))
                async with SessionLocal() as session:
                    game = await session.scalar(select(Game).where(Game.file_path == str(resolved_path)))
                    created = game is None
                    if not game:
                        game = Game(
                            console_id=console_id,
                            title=display_title,
                            clean_title=display_title,
                            file_path=str(resolved_path),
                        )
                        session.add(game)
                    else:
                        game.title = display_title
                        game.clean_title = display_title
                    if force_hash or not game.file_hash_md5:
                        game.file_hash_md5 = await asyncio.to_thread(md5_file, resolved_path)
                    should_enrich = enrich and (created or not game.summary or not game.cover_local_path)
                    await session.flush()
                    game_id = game.id
                    await session.commit()
                if should_enrich:
                    metadata = await metadata_service.fetch(display_title, language=await self._language())
                    async with SessionLocal() as session:
                        game = await session.get(Game, game_id)
                        if not game:
                            return
                        if metadata.summary:
                            game.summary = metadata.summary
                        if metadata.wikipedia_url:
                            game.wikipedia_url = metadata.wikipedia_url
                        if metadata.cover_path:
                            game.cover_local_path = metadata.cover_path
                        if metadata.banner_path:
                            game.banner_local_path = metadata.banner_path
                        if metadata.developer:
                            game.developer = metadata.developer
                        if metadata.release_date:
                            game.release_date = metadata.release_date
                        if metadata.genre:
                            game.genre = metadata.genre
                        await session.commit()
                self.progress.current_file = path.name
                self.progress.processed += 1
                if created:
                    self.progress.added += 1
                else:
                    self.progress.updated += 1
            except Exception:
                logger.exception("Falha ao processar %s", path)
                self.progress.processed += 1
                self.progress.errors += 1
            await event_bus.publish("scan.progress", self.progress.as_dict())

    @staticmethod
    async def _language() -> str:
        async with SessionLocal() as session:
            return str(await get_setting(session, "general.language", "pt"))


scanner_service = RomScannerService()

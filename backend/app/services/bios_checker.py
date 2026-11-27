import asyncio
import hashlib
import platform
from pathlib import Path

from sqlalchemy.ext.asyncio import AsyncSession

from ..catalog import CONSOLE_DEFINITIONS
from ..config import get_settings
from ..database import get_setting
from ..models import Console
from ..schemas import BiosFileStatus, ConsoleStatusRead


def md5_file(path: Path) -> str:
    digest = hashlib.md5(usedforsecurity=False)
    with path.open("rb") as file:
        for chunk in iter(lambda: file.read(1024 * 1024), b""):
            digest.update(chunk)
    return digest.hexdigest()


def resolve_core_path(console: Console, cores_root: str | None = None) -> Path | None:
    settings = get_settings()
    definition = CONSOLE_DEFINITIONS[console.slug]
    extension = ".dll" if platform.system() == "Windows" else ".so"
    directories = [settings.cores_dir]
    if cores_root:
        directories.insert(0, Path(cores_root).expanduser())
    candidates: list[Path] = []
    if console.core_path:
        configured = Path(console.core_path).expanduser()
        candidates.append(configured)
        if not configured.is_absolute():
            candidates.extend(directory / configured for directory in directories)
            candidates.extend(directory / configured.name for directory in directories)
        if configured.suffix not in (".dll", ".so", ".exe"):
            candidates.extend(path.with_name(path.name + extension) for path in list(candidates))
    for directory in directories:
        for core_name in definition.core_candidates:
            candidates.extend((directory / f"{core_name}{extension}", directory / core_name))
    return next((path for path in candidates if path.is_file()), None)


def resolve_executable(console: Console, setting_value: str | None = None) -> Path | None:
    from shutil import which

    definition = CONSOLE_DEFINITIONS[console.slug]
    executable_name = {
        "ps3": ("rpcs3.exe", "rpcs3"),
        "xbox": ("xemu.exe", "xemu"),
        "xbox360": ("xenia_canary.exe", "xenia_canary", "xenia"),
        "ps2": ("pcsx2.exe", "pcsx2"),
        "switch": ("ryujinx.exe", "ryujinx"),
    }.get(console.slug, ())
    candidates: list[Path] = []
    if setting_value:
        candidates.append(Path(setting_value).expanduser())
    for name in executable_name:
        located = which(name)
        if located:
            candidates.append(Path(located))
    for name in executable_name:
        candidates.append(get_settings().cores_dir / name)
    return next((path for path in candidates if path.is_file()), None)


def locate_bios(directory: Path, filename: str) -> Path:
    direct = directory / filename
    if direct.is_file() or not directory.is_dir():
        return direct
    return next((path for path in directory.iterdir() if path.name.casefold() == filename.casefold()), direct)


async def console_status(session: AsyncSession, console: Console, game_count: int) -> ConsoleStatusRead:
    definition = CONSOLE_DEFINITIONS[console.slug]
    settings = get_settings()
    bios_directory_value = await get_setting(session, "paths.bios_dir", settings.bios_dir)
    cores_root = await get_setting(session, "paths.cores_root")
    expected_hashes = await get_setting(session, "bios.expected_md5", {})
    bios_directory = Path(bios_directory_value).expanduser() if bios_directory_value else settings.bios_dir
    bios_files: list[BiosFileStatus] = []
    group_results: list[bool] = []
    if definition.bios:
        seen: set[str] = set()
        for group in definition.bios.groups:
            group_ready = False
            for filename in group:
                if filename.lower() in seen:
                    continue
                seen.add(filename.lower())
                path = locate_bios(bios_directory, filename)
                exists = path.is_file()
                expected = (definition.bios.expected_md5 or {}).get(filename)
                if not expected:
                    expected = next(
                        (value for key, value in expected_hashes.items() if key.casefold() == filename.casefold()),
                        None,
                    )
                actual = await asyncio.to_thread(md5_file, path) if exists and expected else None
                hash_ok = (actual == expected) if actual and expected else None
                bios_files.append(
                    BiosFileStatus(
                        filename=filename,
                        exists=exists,
                        expected_md5=expected,
                        actual_md5=actual,
                        hash_ok=hash_ok,
                    )
                )
                group_ready = group_ready or (exists and hash_ok is not False)
            group_results.append(group_ready)
    bios_ready = True if not definition.bios or definition.bios.optional else all(group_results)
    console.bios_required = bool(definition.bios and definition.bios.required)
    core_path = resolve_core_path(console, cores_root) if definition.engine == "libretro" else None
    executable_setting = await get_setting(session, definition.executable_setting) if definition.executable_setting else None
    executable = resolve_executable(console, executable_setting) if definition.engine == "standalone" else None
    console.bios_status = bios_ready
    await session.flush()
    return ConsoleStatusRead(
        id=console.id,
        slug=console.slug,
        name=console.name,
        manufacturer=console.manufacturer,
        release_year=console.release_year,
        generation=definition.generation,
        engine=definition.engine,
        extensions=list(definition.extensions),
        game_count=game_count,
        bios_required=console.bios_required,
        bios_ready=bios_ready,
        core_candidates=list(definition.core_candidates),
        core_path=str(core_path or console.core_path or ""),
        core_ready=bool(core_path),
        executable_ready=bool(executable),
        bios_files=bios_files,
        firmware_note=definition.firmware_note,
        firmware_source=definition.firmware_source,
        rom_directory=console.rom_directory,
    )

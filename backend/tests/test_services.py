import platform
from pathlib import Path

import pytest
from sqlalchemy import select

from app.database import SessionLocal, init_database, set_setting
from app.engines.base import EmulatorUnavailable
from app.engines.manager import emulator_manager
from app.models import Console, Game
from app.routers.games import list_games
from app.seed import seed_catalog
from app.services.bios_checker import console_status
from app.services.scanner import scanner_service
from app.services.wikipedia import MetadataResult, metadata_service


@pytest.mark.asyncio
async def test_scanner_indexes_only_real_files_without_network(tmp_path: Path, monkeypatch: pytest.MonkeyPatch) -> None:
    await init_database()
    rom = tmp_path / "Real Test Rom (USA) (Rev 1).nes"
    rom.write_bytes(b"test rom content")

    async def fake_metadata(_title: str, language: str = "pt") -> MetadataResult:
        return MetadataResult(summary="Metadado retornado pelo cliente de teste.")

    monkeypatch.setattr(metadata_service, "fetch", fake_metadata)
    async with SessionLocal() as session:
        await seed_catalog(session)
        console = await session.scalar(select(Console).where(Console.slug == "nes"))
        console.rom_directory = str(tmp_path)
        await session.commit()
        console_id = console.id
    accepted = scanner_service.start(console_id, enrich=True, force_hash=True)
    assert accepted
    await scanner_service._task
    assert scanner_service.progress.added == 1
    assert scanner_service.progress.errors == 0
    async with SessionLocal() as session:
        game = await session.scalar(select(Game).where(Game.file_path == str(rom.resolve())))
        assert game is not None
        assert game.clean_title == "Real Test Rom"
        assert len(game.file_hash_md5) == 32
        assert game.summary
        result = await list_games(q="Real", favorites=False, sort="title", page=1, page_size=60, session=session)
        assert result.total == 1


@pytest.mark.asyncio
async def test_bios_and_core_paths_respect_settings(tmp_path: Path) -> None:
    await init_database()
    bios_directory = tmp_path / "bios"
    core_directory = tmp_path / "cores"
    bios_directory.mkdir()
    core_directory.mkdir()
    (bios_directory / "scph-70012.BIN").write_bytes(b"test bios")
    extension = ".dll" if platform.system() == "Windows" else ".so"
    (core_directory / f"mesen_libretro{extension}").write_bytes(b"test core")
    async with SessionLocal() as session:
        await seed_catalog(session)
        await set_setting(session, "paths.bios_dir", str(bios_directory))
        await set_setting(session, "paths.cores_root", str(core_directory))
        ps2 = await session.scalar(select(Console).where(Console.slug == "ps2"))
        nes = await session.scalar(select(Console).where(Console.slug == "nes"))
        ps2_status = await console_status(session, ps2, 0)
        nes_status = await console_status(session, nes, 0)
        assert ps2_status.bios_ready
        assert ps2_status.bios_files[0].exists
        assert nes_status.core_ready


@pytest.mark.asyncio
async def test_verified_firmware_catalog_and_switch_keys(tmp_path: Path) -> None:
    await init_database()
    bios_directory = tmp_path / "firmware"
    bios_directory.mkdir()
    async with SessionLocal() as session:
        await seed_catalog(session)
        await set_setting(session, "paths.bios_dir", str(bios_directory))
        ps1 = await session.scalar(select(Console).where(Console.slug == "ps1"))
        xbox = await session.scalar(select(Console).where(Console.slug == "xbox"))
        switch = await session.scalar(select(Console).where(Console.slug == "switch"))
        gamecube = await session.scalar(select(Console).where(Console.slug == "gamecube"))
        xenia = await session.scalar(select(Console).where(Console.slug == "xbox360"))
        ps1_status = await console_status(session, ps1, 0)
        xbox_status = await console_status(session, xbox, 0)
        switch_status = await console_status(session, switch, 0)
        gamecube_status = await console_status(session, gamecube, 0)
        xenia_status = await console_status(session, xenia, 0)
        assert next(item.expected_md5 for item in ps1_status.bios_files if item.filename == "scph5501.bin") == "490f666e1afb15b7362b406ed1cea246"
        assert next(item.expected_md5 for item in xbox_status.bios_files if item.filename == "mcpx_1.0.bin") == "d49c52a4102f6df7bcf8d0617ac475ed"
        assert not switch_status.bios_ready
        assert {item.filename for item in switch_status.bios_files} == {"prod.keys", "title.keys"}
        assert gamecube_status.bios_ready and not gamecube_status.bios_required
        assert xenia_status.bios_ready and not xenia_status.bios_files
        (bios_directory / "openbios.bin").write_bytes(b"user supplied open bios")
        (bios_directory / "prod.keys").write_bytes(b"user supplied keys")
        (bios_directory / "title.keys").write_bytes(b"user supplied keys")
        assert (await console_status(session, ps1, 0)).bios_ready
        assert (await console_status(session, switch, 0)).bios_ready


@pytest.mark.asyncio
async def test_launch_fails_clearly_when_core_is_missing(tmp_path: Path) -> None:
    await init_database()
    rom = tmp_path / "Missing Core Game.nes"
    rom.write_bytes(b"test")
    async with SessionLocal() as session:
        await seed_catalog(session)
        await set_setting(session, "paths.cores_root", str(tmp_path / "empty-cores"))
        console = await session.scalar(select(Console).where(Console.slug == "nes"))
        game = Game(console_id=console.id, title="Missing Core Game", clean_title="Missing Core Game", file_path=str(rom))
        session.add(game)
        await session.commit()
        game_id = game.id
    with pytest.raises(EmulatorUnavailable, match="Nenhum core"):
        await emulator_manager.launch(game_id, {"fullscreen": True})
    assert emulator_manager.status()["active"] is False

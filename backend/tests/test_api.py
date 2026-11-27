from datetime import date
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

from app.main import app


def test_health_and_empty_library() -> None:
    with TestClient(app) as client:
        health = client.get("/api/health")
        assert health.status_code == 200
        assert health.json()["status"] == "ok"
        games = client.get("/api/games")
        assert games.status_code == 200
        assert games.json()["total"] == 0
        assert games.json()["items"] == []


def test_console_catalog_is_real_and_complete() -> None:
    with TestClient(app) as client:
        response = client.get("/api/consoles")
        assert response.status_code == 200
        consoles = response.json()
        assert len(consoles) == 12
        assert {item["slug"] for item in consoles} == {
            "nes", "snes", "n64", "ps1", "ps2", "ps3", "xbox", "xbox360", "psp", "gamecube", "wii", "switch"
        }
        assert all(item["game_count"] == 0 for item in consoles)


def test_settings_roundtrip_and_validation() -> None:
    with TestClient(app) as client:
        response = client.put(
            "/api/settings",
            json={"settings": [{"key": "graphics.internal_resolution", "value": "2x"}]},
        )
        assert response.status_code == 200
        assert response.json()["graphics.internal_resolution"] == "2x"
        invalid = client.put("/api/settings", json={"settings": [{"key": "invalid.key", "value": 1}]})
        assert invalid.status_code == 400


@pytest.mark.parametrize(
    ("filename", "expected"),
    [
        ("Shadow of the Colossus (USA) (En,Ja).chd", "Shadow of the Colossus"),
        ("Super_Mario_World_(USA)_[!].smc", "Super Mario World"),
        ("The Legend of Zelda (Europe) (Rev 1).sfc", "The Legend of Zelda"),
        ("Final Fantasy VII (USA) (Disc 1).cue", "Final Fantasy VII"),
    ],
)
def test_clean_game_title(filename: str, expected: str) -> None:
    from app.services.normalizer import clean_game_title

    assert clean_game_title(filename) == expected


def test_release_date_parser() -> None:
    from app.services.wikipedia import parse_release_date

    assert parse_release_date("October 18, 2005") == date(2005, 10, 18)
    assert parse_release_date("2004-11-17") == date(2004, 11, 17)
    assert parse_release_date(None) is None


def test_scanner_discovers_cue_and_ps3_layout(tmp_path: Path) -> None:
    from app.services.scanner import RomScannerService

    (tmp_path / "Game (USA).bin").write_bytes(b"rom")
    (tmp_path / "Game (USA).cue").write_text('FILE "Game (USA).bin" BINARY')
    ps3 = tmp_path / "Title" / "PS3_GAME"
    ps3.mkdir(parents=True)
    (ps3 / "EBOOT.BIN").write_bytes(b"eboot")
    files = RomScannerService._discover_files(tmp_path, (".bin", ".cue", ".iso"), "ps3")
    assert len(files) == 2
    assert any(path.suffix == ".cue" for path in files)
    assert any(path.name == "EBOOT.BIN" for path in files)

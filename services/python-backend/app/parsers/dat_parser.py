from __future__ import annotations
import xml.etree.ElementTree as ET
from dataclasses import dataclass

@dataclass
class DatEntry:
    game_name: str
    rom_name: str
    size_bytes: int | None
    crc32: str | None
    md5: str | None
    sha256: str | None

def parse_dat(xml_text: str) -> list[DatEntry]:
    """Basic No-Intro/Redump XML DAT parser (clrmamepro XML format)."""
    root = ET.fromstring(xml_text)
    entries: list[DatEntry] = []
    for game in root.iter("game"):
        gname = game.get("name", "")
        for rom in game.iter("rom"):
            size = rom.get("size")
            entries.append(DatEntry(
                game_name=gname,
                rom_name=rom.get("name", ""),
                size_bytes=int(size) if size and size.isdigit() else None,
                crc32=(rom.get("crc") or None),
                md5=(rom.get("md5") or None),
                sha256=(rom.get("sha256") or rom.get("sha1") or None),
            ))
    return entries

import re
import unicodedata
from pathlib import Path


REGION_TAGS = re.compile(
    r"[\[(](?:USA|Europe|Japan|World|Korea|Asia|Australia|Brazil|China|France|Germany|Italy|Spain|UK|"
    r"En|Ja|Fr|De|Es|It|Ko|Zh|Pt|Nl|Sv|No|Da|Fi|Pl|Ru|Ar|NTSC|PAL)[^)\]]*[\])]",
    re.IGNORECASE,
)
REVISION_TAGS = re.compile(r"[\[(](?:Rev(?:ision)?\s*[\w.]+|v(?:er(?:sion)?)?\s*[\w.]+|Proto|Sample|Demo)[\])]", re.IGNORECASE)
QUALITY_TAGS = re.compile(r"[\[(](?:![^)\]]*|\?[^)\]]*|Track\s*\d+|Disc\s*\d+|Disk\s*\d+)[\])]", re.IGNORECASE)
MULTI_PART_TAGS = re.compile(r"[\[(](?:Disc|Disk|Track|Side)\s*([^)\]]+)[\])]", re.IGNORECASE)
WIKITEXT_REFS = re.compile(r"<ref[^>]*>.*?</ref>|<ref[^>]*/>", re.IGNORECASE | re.DOTALL)
WIKITEXT_LINKS = re.compile(r"\[\[(?:[^]|]*\|)?([^]|]+)\]\]")
WIKITEXT_TEMPLATES = re.compile(r"\{\{(?:[^{}]|\{[^{}]*\})*\}\}")


def clean_game_title(filename: str) -> str:
    title = Path(filename).stem
    title = MULTI_PART_TAGS.sub("", title)
    title = REGION_TAGS.sub("", title)
    title = REVISION_TAGS.sub("", title)
    title = QUALITY_TAGS.sub("", title)
    title = re.sub(r"\([^)]*\)$", lambda match: match.group(0) if re.search(r"\d", match.group(0)) else "", title)
    title = re.sub(r"\[[^]]*\]$", "", title)
    title = re.sub(r"[._]+", " ", title)
    title = re.sub(r"\s+", " ", title).strip(" -_")
    return title or Path(filename).stem


def search_key(value: str) -> str:
    normalized = unicodedata.normalize("NFKD", value)
    normalized = "".join(character for character in normalized if not unicodedata.combining(character))
    return re.sub(r"[^\w]+", " ", normalized, flags=re.UNICODE).strip().lower()


def safe_filename(value: str, max_length: int = 80) -> str:
    value = unicodedata.normalize("NFKD", value)
    value = "".join(character for character in value if not unicodedata.combining(character))
    value = re.sub(r"[^A-Za-z0-9_-]+", "_", value).strip("_")
    return (value or "cover")[:max_length]


def clean_wikitext(value: str) -> str:
    value = WIKITEXT_REFS.sub("", value)
    value = re.sub(r"<[^>]+>", "", value)
    value = WIKITEXT_LINKS.sub(r"\1", value)
    value = WIKITEXT_TEMPLATES.sub(lambda match: match.group(0).split("|")[-1].rstrip("}"), value)
    value = re.sub(r"'''?", "", value)
    value = re.sub(r"\s+", " ", value)
    return value.strip(" ,;|")


def extract_rom_extension(filename: str) -> str:
    return Path(filename).suffix.lower()


def find_disc_title(path: Path) -> str:
    if path.is_dir() and (path / "PS3_GAME" / "EBOOT.BIN").is_file():
        return f"{path.name} (PS3_GAME)"
    title = path.stem
    match = re.search(r"(?:\s+|_)((?:Disc|Disk|Track|Side)\s*\d+)\s*$", title, re.IGNORECASE)
    return title[: match.start()].strip() if match else title

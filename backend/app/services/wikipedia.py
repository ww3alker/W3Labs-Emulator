import asyncio
import hashlib
import logging
import re
from dataclasses import dataclass
from datetime import date
from io import BytesIO
from pathlib import Path
from urllib.parse import quote

import httpx
from PIL import Image, ImageOps, UnidentifiedImageError

from ..config import get_settings
from .normalizer import clean_wikitext, safe_filename


logger = logging.getLogger(__name__)
USER_AGENT = "W3Labs-Emulator/1.0 (https://w3labs.dev; contato@w3labs.dev)"
REST_BASE = "https://{language}.wikipedia.org/api/rest_v1/page/summary/{title}"
ACTION_API = "https://{language}.wikipedia.org/w/api.php"


@dataclass
class MetadataResult:
    wikipedia_url: str | None = None
    summary: str | None = None
    cover_path: str | None = None
    banner_path: str | None = None
    developer: str | None = None
    release_date: date | None = None
    genre: str | None = None


class MetadataError(RuntimeError):
    pass


class MetadataService:
    def __init__(self) -> None:
        self.settings = get_settings()
        self._request_lock = asyncio.Semaphore(2)

    def _client(self) -> httpx.AsyncClient:
        return httpx.AsyncClient(
            headers={"User-Agent": USER_AGENT, "Accept": "application/json"},
            timeout=httpx.Timeout(20.0, connect=10.0),
            follow_redirects=True,
        )

    async def fetch(self, title: str, language: str = "pt") -> MetadataResult:
        clean_title = title.strip()
        if not clean_title:
            raise MetadataError("Título vazio")
        languages = ["pt", "en"] if language == "pt" else ["en", "pt"]
        async with self._client() as client:
            for current_language in languages:
                summary = await self._summary(client, current_language, clean_title)
                if not summary:
                    for candidate in await self._search(client, current_language, clean_title):
                        summary = await self._summary(client, current_language, candidate)
                        if summary:
                            break
                if summary:
                    details = await self._article_details(client, current_language, summary["title"])
                    result = MetadataResult(
                        wikipedia_url=(summary.get("content_urls", {}).get("desktop", {}).get("page")),
                        summary=summary.get("extract"),
                        developer=details.get("developer"),
                        release_date=parse_release_date(details.get("release")),
                        genre=details.get("genre"),
                    )
                    image_url = summary.get("originalimage", {}).get("source") or summary.get("thumbnail", {}).get("source")
                    if image_url:
                        try:
                            result.cover_path, result.banner_path = await self._cache_images(client, clean_title, image_url)
                        except Exception:
                            logger.warning("Falha ao armazenar a capa de %s", clean_title, exc_info=True)
                    return result
        return MetadataResult()

    async def _summary(self, client: httpx.AsyncClient, language: str, title: str) -> dict | None:
        url = REST_BASE.format(language=language, title=quote(title, safe=""))
        try:
            async with self._request_lock:
                response = await client.get(url)
            if response.status_code == 404:
                return None
            response.raise_for_status()
            payload = response.json()
            if payload.get("type") in {"disambiguation", "missing"}:
                return None
            return payload
        except httpx.HTTPError:
            logger.warning("Wikipedia indisponível para %s (%s)", title, language, exc_info=True)
            return None

    async def _search(self, client: httpx.AsyncClient, language: str, title: str) -> list[str]:
        params = {
            "action": "query",
            "list": "search",
            "srsearch": f'"{title}" video game',
            "srnamespace": 0,
            "srlimit": 5,
            "format": "json",
            "utf8": 1,
        }
        try:
            async with self._request_lock:
                response = await client.get(ACTION_API.format(language=language), params=params)
            response.raise_for_status()
            return [item["title"] for item in response.json().get("query", {}).get("search", [])]
        except (httpx.HTTPError, KeyError, ValueError):
            logger.warning("Busca da Wikipedia falhou para %s", title, exc_info=True)
            return []

    async def _article_details(self, client: httpx.AsyncClient, language: str, article_title: str) -> dict[str, str]:
        params = {
            "action": "query",
            "prop": "revisions",
            "rvprop": "content",
            "rvslots": "main",
            "formatversion": 2,
            "titles": article_title,
            "format": "json",
        }
        try:
            async with self._request_lock:
                response = await client.get(ACTION_API.format(language=language), params=params)
            response.raise_for_status()
            pages = response.json().get("query", {}).get("pages", [])
            if not pages or "revisions" not in pages[0]:
                return {}
            wikitext = pages[0]["revisions"][0]["slots"]["main"]["content"]
            result: dict[str, str] = {}
            for line in wikitext.splitlines():
                match = re.match(r"\s*\|\s*(developer|developers|genre|genres|release)\s*=\s*(.+)", line, re.IGNORECASE)
                if not match:
                    continue
                key = "developer" if match.group(1).lower().startswith("developer") else (
                    "genre" if match.group(1).lower().startswith("genre") else "release"
                )
                value = clean_wikitext(match.group(2))
                if value and key not in result:
                    result[key] = value
            return result
        except (httpx.HTTPError, KeyError, ValueError, IndexError):
            logger.warning("Não foi possível ler o infobox de %s", article_title, exc_info=True)
            return {}

    async def _cache_images(
        self, client: httpx.AsyncClient, title: str, image_url: str
    ) -> tuple[str, str]:
        filename = f"{safe_filename(title)}_{hashlib.sha1(image_url.encode()).hexdigest()[:10]}.webp"
        covers_directory = self.settings.cache_dir / "covers"
        thumbnails_directory = self.settings.cache_dir / "thumbnails"
        covers_directory.mkdir(parents=True, exist_ok=True)
        thumbnails_directory.mkdir(parents=True, exist_ok=True)
        cover_path = covers_directory / filename
        thumbnail_path = thumbnails_directory / filename
        banner_path = covers_directory / f"banner_{filename}"
        if not cover_path.is_file() or not thumbnail_path.is_file() or not banner_path.is_file():
            async with self._request_lock:
                response = await client.get(image_url)
            response.raise_for_status()
            try:
                image = Image.open(BytesIO(response.content))
                image.load()
                image = ImageOps.exif_transpose(image).convert("RGB")
            except UnidentifiedImageError as error:
                raise MetadataError("Imagem inválida retornada pela Wikipedia") from error
            await asyncio.to_thread(self._write_images, image, cover_path, thumbnail_path, banner_path)
        return f"covers/{filename}", f"covers/banner_{filename}"

    @staticmethod
    def _write_images(image: Image.Image, cover: Path, thumbnail: Path, banner: Path) -> None:
        cover_image = ImageOps.contain(image, (900, 1200), Image.Resampling.LANCZOS)
        cover_image.save(cover, "WEBP", quality=88, method=6)
        ImageOps.fit(cover_image, (360, 500), Image.Resampling.LANCZOS).save(
            thumbnail, "WEBP", quality=82, method=6
        )
        ImageOps.fit(image, (1500, 560), Image.Resampling.LANCZOS, centering=(0.5, 0.35)).save(
            banner, "WEBP", quality=86, method=6
        )


def parse_release_date(value: str | None) -> date | None:
    if not value:
        return None
    match = re.search(r"\b(19\d{2}|20\d{2})\b", value)
    if not match:
        return None
    year = int(match.group(1))
    months = {
        "january": 1, "february": 2, "march": 3, "april": 4, "may": 5, "june": 6,
        "july": 7, "august": 8, "september": 9, "october": 10, "november": 11, "december": 12,
        "janeiro": 1, "fevereiro": 2, "março": 3, "abril": 4, "maio": 5, "junho": 6,
        "julho": 7, "agosto": 8, "setembro": 9, "outubro": 10, "novembro": 11, "dezembro": 12,
    }
    iso = re.search(r"\b(\d{4})-(\d{2})-(\d{2})\b", value)
    if iso:
        try:
            return date(*map(int, iso.groups()))
        except ValueError:
            pass
    month_match = re.search(r"\b(" + "|".join(months) + r")\b", value, re.IGNORECASE)
    day_match = re.search(r"\b(\d{1,2})(?:st|nd|rd|th)?\b", value)
    if month_match and day_match:
        try:
            return date(year, months[month_match.group(1).lower()], int(day_match.group(1)))
        except ValueError:
            pass
    return date(year, 1, 1)


metadata_service = MetadataService()

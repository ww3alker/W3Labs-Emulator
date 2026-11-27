from functools import lru_cache
from pathlib import Path

from pydantic_settings import BaseSettings, SettingsConfigDict


PROJECT_ROOT = Path(__file__).resolve().parents[2]


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_prefix="W3LABS_", env_file=".env", extra="ignore")

    host: str = "127.0.0.1"
    port: int = 8765
    data_dir: Path = PROJECT_ROOT
    database_url: str = ""
    cors_origins: list[str] = ["http://127.0.0.1:5173", "http://localhost:5173"]
    log_level: str = "info"

    @property
    def database_path(self) -> Path:
        return self.data_dir / "w3labs_emulator.db"

    @property
    def resolved_database_url(self) -> str:
        return self.database_url or f"sqlite+aiosqlite:///{self.database_path.as_posix()}"

    @property
    def cache_dir(self) -> Path:
        return self.data_dir / "cache"

    @property
    def bios_dir(self) -> Path:
        return self.data_dir / "bios"

    @property
    def cores_dir(self) -> Path:
        return self.data_dir / "cores"

    @property
    def roms_dir(self) -> Path:
        return self.data_dir / "roms"

    @property
    def saves_dir(self) -> Path:
        return self.data_dir / "saves"


@lru_cache
def get_settings() -> Settings:
    settings = Settings()
    for directory in (
        settings.data_dir,
        settings.cache_dir / "covers",
        settings.cache_dir / "thumbnails",
        settings.bios_dir,
        settings.cores_dir,
        settings.roms_dir,
        settings.saves_dir,
    ):
        directory.mkdir(parents=True, exist_ok=True)
    return settings

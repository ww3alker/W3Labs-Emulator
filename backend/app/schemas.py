from datetime import date, datetime
from typing import Any

from pydantic import BaseModel, ConfigDict, Field


class ORMModel(BaseModel):
    model_config = ConfigDict(from_attributes=True)


class ConsoleRead(ORMModel):
    id: int
    slug: str
    name: str
    manufacturer: str
    release_year: int
    rom_directory: str
    bios_required: bool
    bios_status: bool
    core_path: str | None
    launch_args_template: str


class ConsoleUpdate(BaseModel):
    rom_directory: str | None = None
    core_path: str | None = None
    launch_args_template: str | None = None


class SaveStateRead(ORMModel):
    id: int
    game_id: int
    slot_number: int
    state_file_path: str
    screenshot_path: str | None
    created_at: datetime


class GameRead(ORMModel):
    id: int
    console_id: int
    title: str
    clean_title: str
    file_path: str
    file_hash_md5: str | None
    cover_local_path: str | None
    banner_local_path: str | None
    wikipedia_url: str | None
    summary: str | None
    developer: str | None
    release_date: date | None
    genre: str | None
    playtime_seconds: int
    last_played_at: datetime | None
    is_favorite: bool
    custom_core_override: str | None
    console: ConsoleRead
    save_states: list[SaveStateRead] = []


class GameUpdate(BaseModel):
    title: str | None = Field(None, min_length=1, max_length=300)
    is_favorite: bool | None = None
    custom_core_override: str | None = None


class GameListResponse(BaseModel):
    items: list[GameRead]
    total: int
    page: int
    page_size: int


class ControllerProfileRead(ORMModel):
    id: int
    name: str
    console_id: int | None
    device_guid: str
    mapping_json: dict[str, Any]


class ControllerProfileWrite(BaseModel):
    name: str = Field(min_length=1, max_length=120)
    console_id: int | None = None
    device_guid: str = ""
    mapping_json: dict[str, Any] = Field(default_factory=dict)


class SettingWrite(BaseModel):
    key: str = Field(min_length=1, max_length=120)
    value: Any


class SettingsBulkWrite(BaseModel):
    settings: list[SettingWrite]


class ScanRequest(BaseModel):
    console_id: int | None = None
    enrich: bool = True
    force_hash: bool = False


class ScanAccepted(BaseModel):
    status: str
    message: str


class LaunchRequest(BaseModel):
    game_id: int
    resolution: str = "1x"
    shader: str = "bilinear"
    fullscreen: bool = True


class EmulatorActionRequest(BaseModel):
    action: str = Field(pattern="^(save|load|restart|screenshot|fullscreen|stop)$")
    slot: int = Field(default=1, ge=1, le=10)


class BiosFileStatus(BaseModel):
    filename: str
    exists: bool
    expected_md5: str | None = None
    actual_md5: str | None = None
    hash_ok: bool | None = None


class ConsoleStatusRead(ORMModel):
    id: int
    slug: str
    name: str
    manufacturer: str
    release_year: int
    generation: str
    engine: str
    extensions: list[str]
    game_count: int
    bios_required: bool
    bios_ready: bool
    core_candidates: list[str]
    core_path: str | None
    core_ready: bool
    executable_ready: bool
    bios_files: list[BiosFileStatus]
    firmware_note: str
    firmware_source: str | None
    rom_directory: str


class TelemetryEvent(BaseModel):
    type: str
    data: dict[str, Any]
    timestamp: datetime = Field(default_factory=datetime.utcnow)

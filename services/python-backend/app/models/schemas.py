from __future__ import annotations
from typing import Literal
from pydantic import BaseModel, Field, field_validator

class AcceptedFile(BaseModel):
    canonical_name: str
    region: str | None = None
    size_bytes: int | None = None
    md5: str | None = None
    sha256: str | None = None
    priority: int = 1
    auxiliary: bool = False

class BiosSystem(BaseModel):
    system_id: str
    display_name: str
    bios_required: bool
    hle_fallback_available: bool
    hle_warning: str | None = None
    accepted_files: list[AcceptedFile] = []

class BiosManifest(BaseModel):
    version: str

    @field_validator("version", mode="before")
    @classmethod
    def _version_to_str(cls, v):
        return str(v)
    systems: list[BiosSystem]

class BiosValidateRequest(BaseModel):
    """Hash-only validation. Never send BIOS binary content (BYOB)."""
    filename: str
    size_bytes: int = Field(ge=0)
    md5: str | None = None
    sha256: str | None = None

class BiosValidationResult(BaseModel):
    status: Literal["verified", "corrupted_or_unknown", "unknown_file", "size_mismatch", "unverifiable_no_reference_hash"]
    system_id: str | None = None
    canonical_name: str | None = None
    region: str | None = None
    message: str

class LibraryItem(BaseModel):
    filename: str
    size_bytes: int = Field(ge=0)
    md5: str | None = None
    sha256: str | None = None
    crc32: str | None = None

class LibraryMatchRequest(BaseModel):
    items: list[LibraryItem]
    # Optional DAT-derived reference entries supplied by the caller.
    references: list[LibraryItem] = []

class LibraryMatch(BaseModel):
    filename: str
    status: Literal["verified", "corrupted_or_unknown", "unknown"]
    matched_name: str | None = None
    message: str

class LibraryMatchResponse(BaseModel):
    matches: list[LibraryMatch]

class SavePutRequest(BaseModel):
    slot: int = Field(ge=0)
    data_base64: str
    device_id: str = "unknown"

class SaveRecord(BaseModel):
    game_uid: str
    slot: int
    etag: str
    size_bytes: int
    sha256: str
    device_id: str
    data_base64: str

class OcrTranslateRequest(BaseModel):
    image_base64: str | None = None
    text_hint: str | None = None
    source_lang: str = "auto"
    target_lang: str = "pt-BR"

class OcrTranslateResponse(BaseModel):
    engine: str
    is_local_adapter: bool
    source_text: str
    translated_text: str
    note: str

class DiagnoseRequest(BaseModel):
    system_id: str
    core: str | None = None
    bios_status: Literal["verified", "missing", "corrupted_or_unknown", "not_required", "hle"] = "missing"
    fps: float | None = None
    error_message: str | None = None

class DiagnoseResponse(BaseModel):
    severity: Literal["ok", "warning", "error"]
    findings: list[str]
    recommendations: list[str]

class AiChatMessage(BaseModel):
    role: Literal["system", "user", "assistant"]
    content: str = Field(min_length=1, max_length=12000)

class AiChatRequest(BaseModel):
    """Proxy UnoRouter: a chave vem do ambiente do servidor, nunca do cliente."""
    messages: list[AiChatMessage] = Field(min_length=1, max_length=40)
    model: str | None = None  # padrão free-auto (ou UNOROUTER_MODEL)
    stream: bool = False

class AiChatResponse(BaseModel):
    content: str
    model: str

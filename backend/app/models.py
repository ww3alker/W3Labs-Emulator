from datetime import date, datetime
from typing import Any

from sqlalchemy import Boolean, Date, DateTime, ForeignKey, Index, Integer, JSON, String, Text, UniqueConstraint
from sqlalchemy.orm import DeclarativeBase, Mapped, mapped_column, relationship


class Base(DeclarativeBase):
    pass


class Console(Base):
    __tablename__ = "consoles"

    id: Mapped[int] = mapped_column(primary_key=True)
    slug: Mapped[str] = mapped_column(String(40), unique=True, nullable=False)
    name: Mapped[str] = mapped_column(String(100), nullable=False)
    manufacturer: Mapped[str] = mapped_column(String(80), nullable=False)
    release_year: Mapped[int] = mapped_column(Integer, nullable=False)
    rom_directory: Mapped[str] = mapped_column(String(1024), nullable=False)
    bios_required: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    bios_status: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    core_path: Mapped[str | None] = mapped_column(String(1024))
    launch_args_template: Mapped[str] = mapped_column(Text, default="{game_path}", nullable=False)

    games: Mapped[list["Game"]] = relationship(back_populates="console", cascade="all, delete-orphan")


class Game(Base):
    __tablename__ = "games"
    __table_args__ = (
        UniqueConstraint("file_path", name="uq_games_file_path"),
        Index("ix_games_console_title", "console_id", "title"),
        Index("ix_games_clean_title", "clean_title"),
        Index("ix_games_favorite", "is_favorite"),
        Index("ix_games_last_played", "last_played_at"),
    )

    id: Mapped[int] = mapped_column(primary_key=True)
    console_id: Mapped[int] = mapped_column(ForeignKey("consoles.id", ondelete="CASCADE"), nullable=False)
    title: Mapped[str] = mapped_column(String(300), nullable=False)
    clean_title: Mapped[str] = mapped_column(String(300), nullable=False)
    file_path: Mapped[str] = mapped_column(String(2048), nullable=False)
    file_hash_md5: Mapped[str | None] = mapped_column(String(32), index=True)
    cover_local_path: Mapped[str | None] = mapped_column(String(1024))
    banner_local_path: Mapped[str | None] = mapped_column(String(1024))
    wikipedia_url: Mapped[str | None] = mapped_column(String(1024))
    summary: Mapped[str | None] = mapped_column(Text)
    developer: Mapped[str | None] = mapped_column(String(300))
    release_date: Mapped[date | None] = mapped_column(Date)
    genre: Mapped[str | None] = mapped_column(String(300))
    playtime_seconds: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    last_played_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    is_favorite: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    custom_core_override: Mapped[str | None] = mapped_column(String(1024))

    console: Mapped[Console] = relationship(back_populates="games")
    save_states: Mapped[list["SaveState"]] = relationship(
        back_populates="game", cascade="all, delete-orphan", order_by="SaveState.slot_number"
    )


class SaveState(Base):
    __tablename__ = "save_states"
    __table_args__ = (UniqueConstraint("game_id", "slot_number", name="uq_save_state_game_slot"),)

    id: Mapped[int] = mapped_column(primary_key=True)
    game_id: Mapped[int] = mapped_column(ForeignKey("games.id", ondelete="CASCADE"), nullable=False, index=True)
    slot_number: Mapped[int] = mapped_column(Integer, nullable=False)
    state_file_path: Mapped[str] = mapped_column(String(2048), nullable=False)
    screenshot_path: Mapped[str | None] = mapped_column(String(2048))
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=datetime.utcnow, nullable=False)

    game: Mapped[Game] = relationship(back_populates="save_states")


class ControllerProfile(Base):
    __tablename__ = "controller_profiles"
    __table_args__ = (Index("ix_controller_profiles_console_device", "console_id", "device_guid"),)

    id: Mapped[int] = mapped_column(primary_key=True)
    name: Mapped[str] = mapped_column(String(120), nullable=False)
    console_id: Mapped[int | None] = mapped_column(ForeignKey("consoles.id", ondelete="CASCADE"))
    device_guid: Mapped[str] = mapped_column(String(300), default="", nullable=False)
    mapping_json: Mapped[dict[str, Any]] = mapped_column(JSON, default=dict, nullable=False)


class AppSetting(Base):
    __tablename__ = "app_settings"

    key: Mapped[str] = mapped_column(String(120), primary_key=True)
    value: Mapped[Any] = mapped_column(JSON, nullable=False)

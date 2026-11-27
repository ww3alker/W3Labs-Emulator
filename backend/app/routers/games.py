from datetime import datetime, timezone

import re

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import asc, desc, func, or_, select, text
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from .. import database
from ..database import get_session, get_setting
from ..events import event_bus
from ..models import Console, Game, SaveState
from ..schemas import GameListResponse, GameRead, GameUpdate
from ..services.scanner import scanner_service
from ..services.wikipedia import MetadataError, metadata_service


router = APIRouter(prefix="/api/games", tags=["games"])


@router.get("", response_model=GameListResponse)
async def list_games(
    console_id: int | None = None,
    q: str | None = None,
    favorites: bool = False,
    sort: str = Query("title", pattern="^(title|recent|last_played|playtime|favorite)$"),
    page: int = Query(1, ge=1),
    page_size: int = Query(60, ge=1, le=200),
    session: AsyncSession = Depends(get_session),
) -> GameListResponse:
    filters = []
    if console_id:
        filters.append(Game.console_id == console_id)
    if favorites:
        filters.append(Game.is_favorite.is_(True))
    if q:
        term = f"%{q.strip()}%"
        like_filter = or_(Game.title.ilike(term), Game.clean_title.ilike(term), Game.developer.ilike(term))
        tokens = re.findall(r"\w+", q, flags=re.UNICODE)
        if database.fts_available and tokens:
            match = " AND ".join(f'"{token}"*' for token in tokens)
            fts_ids = select(text("rowid")).select_from(text("games_fts")).where(text("games_fts MATCH :fts_query")).params(fts_query=match)
            filters.append(or_(like_filter, Game.id.in_(fts_ids)))
        else:
            filters.append(like_filter)
    count_statement = select(func.count(Game.id)).where(*filters)
    total = await session.scalar(count_statement) or 0
    order = {
        "title": asc(Game.title),
        "recent": desc(Game.last_played_at),
        "last_played": desc(Game.last_played_at),
        "playtime": desc(Game.playtime_seconds),
        "favorite": desc(Game.is_favorite),
    }[sort]
    statement = (
        select(Game)
        .where(*filters)
        .options(selectinload(Game.console), selectinload(Game.save_states))
        .order_by(order, asc(Game.title))
        .offset((page - 1) * page_size)
        .limit(page_size)
    )
    items = list((await session.scalars(statement)).all())
    return GameListResponse(items=items, total=total, page=page, page_size=page_size)


@router.get("/recent", response_model=list[GameRead])
async def recent_games(limit: int = Query(8, ge=1, le=20), session: AsyncSession = Depends(get_session)) -> list[Game]:
    statement = (
        select(Game)
        .where(Game.last_played_at.is_not(None))
        .options(selectinload(Game.console), selectinload(Game.save_states))
        .order_by(desc(Game.last_played_at))
        .limit(limit)
    )
    return list((await session.scalars(statement)).all())


@router.get("/stats")
async def library_stats(session: AsyncSession = Depends(get_session)) -> dict:
    total = await session.scalar(select(func.count(Game.id))) or 0
    favorites = await session.scalar(select(func.count(Game.id)).where(Game.is_favorite.is_(True))) or 0
    playtime = await session.scalar(select(func.coalesce(func.sum(Game.playtime_seconds), 0))) or 0
    saves = await session.scalar(select(func.count(SaveState.id))) or 0
    return {"total": total, "favorites": favorites, "playtime_seconds": int(playtime), "save_states": saves}


@router.get("/{game_id}", response_model=GameRead)
async def get_game(game_id: int, session: AsyncSession = Depends(get_session)) -> Game:
    game = await session.scalar(
        select(Game)
        .where(Game.id == game_id)
        .options(selectinload(Game.console), selectinload(Game.save_states))
    )
    if not game:
        raise HTTPException(status_code=404, detail="Jogo não encontrado.")
    return game


@router.patch("/{game_id}", response_model=GameRead)
async def update_game(game_id: int, payload: GameUpdate, session: AsyncSession = Depends(get_session)) -> Game:
    game = await session.scalar(
        select(Game)
        .where(Game.id == game_id)
        .options(selectinload(Game.console), selectinload(Game.save_states))
    )
    if not game:
        raise HTTPException(status_code=404, detail="Jogo não encontrado.")
    if payload.title is not None:
        game.title = payload.title.strip()
    if payload.is_favorite is not None:
        game.is_favorite = payload.is_favorite
    if payload.custom_core_override is not None:
        game.custom_core_override = payload.custom_core_override or None
    await session.commit()
    await session.refresh(game)
    return game


@router.post("/{game_id}/metadata", response_model=GameRead)
async def refresh_metadata(game_id: int, session: AsyncSession = Depends(get_session)) -> Game:
    game = await session.scalar(
        select(Game)
        .where(Game.id == game_id)
        .options(selectinload(Game.console), selectinload(Game.save_states))
    )
    if not game:
        raise HTTPException(status_code=404, detail="Jogo não encontrado.")
    try:
        metadata = await metadata_service.fetch(game.clean_title)
    except MetadataError as error:
        raise HTTPException(status_code=502, detail=str(error)) from error
    for field in ("summary", "wikipedia_url", "developer", "release_date", "genre", "cover_local_path", "banner_local_path"):
        value = getattr(metadata, field)
        if value is not None:
            setattr(game, field, value)
    await session.commit()
    await session.refresh(game)
    return game


@router.get("/scan/status")
async def scan_status() -> dict:
    return scanner_service.progress.as_dict()


@router.post("/scan", status_code=202)
async def scan_library(session: AsyncSession = Depends(get_session)) -> dict:
    enrich = bool(await get_setting(session, "metadata.auto_enrich", True))
    accepted = scanner_service.start(console_id=None, enrich=enrich, force_hash=False)
    if not accepted:
        raise HTTPException(status_code=409, detail="Uma verificação já está em andamento.")
    await event_bus.publish("scan.started", scanner_service.progress.as_dict())
    return {"status": "accepted", "message": "Verificação iniciada em segundo plano."}

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from ..database import get_session, get_setting
from ..models import Console, Game
from ..schemas import ConsoleRead, ConsoleStatusRead, ConsoleUpdate, ScanAccepted, ScanRequest
from ..services.bios_checker import console_status
from ..services.scanner import scanner_service


router = APIRouter(prefix="/api/consoles", tags=["consoles"])


@router.get("", response_model=list[ConsoleStatusRead])
async def list_consoles(session: AsyncSession = Depends(get_session)) -> list[ConsoleStatusRead]:
    consoles = list((await session.scalars(select(Console).order_by(Console.id))).all())
    counts = dict((await session.execute(select(Game.console_id, func.count(Game.id)).group_by(Game.console_id))).all())
    return [await console_status(session, console, counts.get(console.id, 0)) for console in consoles]


@router.get("/{console_id}", response_model=ConsoleStatusRead)
async def get_console(console_id: int, session: AsyncSession = Depends(get_session)) -> ConsoleStatusRead:
    console = await session.get(Console, console_id)
    if not console:
        raise HTTPException(status_code=404, detail="Console não encontrado.")
    count = await session.scalar(select(func.count(Game.id)).where(Game.console_id == console_id))
    return await console_status(session, console, count or 0)


@router.patch("/{console_id}", response_model=ConsoleRead)
async def update_console(console_id: int, payload: ConsoleUpdate, session: AsyncSession = Depends(get_session)) -> Console:
    console = await session.get(Console, console_id)
    if not console:
        raise HTTPException(status_code=404, detail="Console não encontrado.")
    if payload.rom_directory is not None:
        console.rom_directory = payload.rom_directory
    if payload.core_path is not None:
        console.core_path = payload.core_path or None
    if payload.launch_args_template is not None:
        console.launch_args_template = payload.launch_args_template
    await session.commit()
    await session.refresh(console)
    return console


@router.post("/{console_id}/scan", response_model=ScanAccepted, status_code=202)
async def scan_console(console_id: int, payload: ScanRequest, session: AsyncSession = Depends(get_session)) -> ScanAccepted:
    enrich = payload.enrich and bool(await get_setting(session, "metadata.auto_enrich", True))
    if not scanner_service.start(console_id=console_id, enrich=enrich, force_hash=payload.force_hash):
        raise HTTPException(status_code=409, detail="Uma verificação já está em andamento.")
    return ScanAccepted(status="accepted", message="Verificação do console iniciada.")

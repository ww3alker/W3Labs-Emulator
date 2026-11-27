from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from ..database import get_session, set_setting
from ..models import AppSetting, ControllerProfile
from ..schemas import ControllerProfileRead, ControllerProfileWrite, SettingsBulkWrite


router = APIRouter(prefix="/api/settings", tags=["settings"])


@router.get("")
async def get_settings_list(session: AsyncSession = Depends(get_session)) -> dict:
    settings = (await session.scalars(select(AppSetting))).all()
    return {setting.key: setting.value for setting in settings}


@router.put("")
async def update_settings(payload: SettingsBulkWrite, session: AsyncSession = Depends(get_session)) -> dict:
    allowed_prefixes = ("general.", "graphics.", "metadata.", "controller.", "paths.", "emulation.", "bios.")
    for setting in payload.settings:
        if not setting.key.startswith(allowed_prefixes):
            raise HTTPException(status_code=400, detail=f"Configuração não permitida: {setting.key}")
        await set_setting(session, setting.key, setting.value)
    await session.commit()
    rows = (await session.scalars(select(AppSetting))).all()
    return {setting.key: setting.value for setting in rows}


@router.get("/controllers", response_model=list[ControllerProfileRead])
async def list_controller_profiles(session: AsyncSession = Depends(get_session)) -> list[ControllerProfile]:
    return list((await session.scalars(select(ControllerProfile).order_by(ControllerProfile.id))).all())


@router.post("/controllers", response_model=ControllerProfileRead, status_code=201)
async def create_controller_profile(payload: ControllerProfileWrite, session: AsyncSession = Depends(get_session)) -> ControllerProfile:
    profile = ControllerProfile(**payload.model_dump())
    session.add(profile)
    await session.commit()
    await session.refresh(profile)
    return profile


@router.put("/controllers/{profile_id}", response_model=ControllerProfileRead)
async def update_controller_profile(
    profile_id: int, payload: ControllerProfileWrite, session: AsyncSession = Depends(get_session)
) -> ControllerProfile:
    profile = await session.get(ControllerProfile, profile_id)
    if not profile:
        raise HTTPException(status_code=404, detail="Perfil de controle não encontrado.")
    for key, value in payload.model_dump().items():
        setattr(profile, key, value)
    await session.commit()
    await session.refresh(profile)
    return profile


@router.delete("/controllers/{profile_id}", status_code=204)
async def delete_controller_profile(profile_id: int, session: AsyncSession = Depends(get_session)) -> None:
    profile = await session.get(ControllerProfile, profile_id)
    if not profile:
        raise HTTPException(status_code=404, detail="Perfil de controle não encontrado.")
    await session.delete(profile)
    await session.commit()

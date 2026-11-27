from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from .catalog import CONSOLE_DEFINITIONS, DEFAULT_SETTINGS
from .config import get_settings
from .models import AppSetting, Console
from .database import set_setting


async def seed_catalog(session: AsyncSession) -> None:
    settings = get_settings()
    for slug, definition in CONSOLE_DEFINITIONS.items():
        existing = await session.scalar(select(Console).where(Console.slug == slug))
        if existing:
            continue
        core = next(iter(definition.core_candidates), None)
        session.add(
            Console(
                slug=slug,
                name=definition.name,
                manufacturer=definition.manufacturer,
                release_year=definition.release_year,
                rom_directory=str(settings.roms_dir / slug),
                bios_required=bool(definition.bios and definition.bios.required),
                bios_status=False,
                core_path=f"cores/{core}" if core else None,
                launch_args_template=definition.args_template,
            )
        )
    for key, value in DEFAULT_SETTINGS.items():
        if not await session.get(AppSetting, key):
            await set_setting(session, key, value)
    await session.flush()

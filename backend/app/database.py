import logging
from collections.abc import AsyncGenerator
from typing import Any

from sqlalchemy import event, text
from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker, create_async_engine

from .config import get_settings
from .models import Base

logger = logging.getLogger(__name__)
settings = get_settings()
engine = create_async_engine(
    settings.resolved_database_url,
    echo=False,
    connect_args={"timeout": 30} if settings.resolved_database_url.startswith("sqlite") else {},
)


@event.listens_for(engine.sync_engine, "connect")
def configure_sqlite(dbapi_connection, _connection_record) -> None:
    cursor = dbapi_connection.cursor()
    cursor.execute("PRAGMA foreign_keys=ON")
    cursor.execute("PRAGMA busy_timeout=30000")
    cursor.execute("PRAGMA journal_mode=WAL")
    cursor.close()


SessionLocal = async_sessionmaker(engine, class_=AsyncSession, expire_on_commit=False)
fts_available = False


async def get_session() -> AsyncGenerator[AsyncSession, None]:
    async with SessionLocal() as session:
        yield session


async def get_setting(session: AsyncSession, key: str, default: Any = None) -> Any:
    from .models import AppSetting

    value = await session.get(AppSetting, key)
    return value.value if value else default


async def set_setting(session: AsyncSession, key: str, value: Any) -> None:
    from .models import AppSetting

    setting = await session.get(AppSetting, key)
    if setting:
        setting.value = value
    else:
        session.add(AppSetting(key=key, value=value))


FTS_SCHEMA = """
CREATE VIRTUAL TABLE IF NOT EXISTS games_fts USING fts5(
    title,
    clean_title,
    developer,
    content='games',
    content_rowid='id',
    tokenize='unicode61 remove_diacritics 2'
);
"""


async def init_database() -> None:
    global fts_available
    async with engine.begin() as connection:
        await connection.run_sync(Base.metadata.create_all)
        try:
            await connection.execute(text(FTS_SCHEMA))
            await connection.execute(text("INSERT INTO games_fts(games_fts) VALUES('rebuild')"))
            for trigger in (
                "games_ai AFTER INSERT ON games BEGIN INSERT INTO games_fts(rowid,title,clean_title,developer) VALUES(new.id,new.title,new.clean_title,new.developer); END;",
                "games_ad AFTER DELETE ON games BEGIN INSERT INTO games_fts(games_fts,rowid,title,clean_title,developer) VALUES('delete',old.id,old.title,old.clean_title,old.developer); END;",
                "games_au AFTER UPDATE ON games BEGIN INSERT INTO games_fts(games_fts,rowid,title,clean_title,developer) VALUES('delete',old.id,old.title,old.clean_title,old.developer); INSERT INTO games_fts(rowid,title,clean_title,developer) VALUES(new.id,new.title,new.clean_title,new.developer); END;",
            ):
                await connection.execute(text(f"CREATE TRIGGER IF NOT EXISTS {trigger}"))
            fts_available = True
        except Exception:
            fts_available = False
            logger.warning("FTS5 indisponível; a busca utilizará LIKE.", exc_info=True)

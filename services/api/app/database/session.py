from collections.abc import AsyncGenerator

from sqlalchemy import text
from sqlalchemy.ext.asyncio import (
    AsyncEngine,
    AsyncSession,
    async_sessionmaker,
    create_async_engine,
)
from sqlalchemy.orm import DeclarativeBase

from app.core.config import get_settings
from app.core.errors import AppError


class Base(DeclarativeBase):
    pass


_engine: AsyncEngine | None = None
_session_factory: async_sessionmaker[AsyncSession] | None = None


def _normalize_database_url(raw_url: str) -> str:
    if raw_url.startswith("postgresql://"):
        return raw_url.replace("postgresql://", "postgresql+asyncpg://", 1)
    return raw_url


def get_engine() -> AsyncEngine | None:
    global _engine
    settings = get_settings()
    if not settings.is_database_configured:
        return None
    if _engine is None:
        url = _normalize_database_url(settings.database_url)
        connect_args = {}
        if url.startswith("postgresql+asyncpg://"):
            # Supabase transaction pooler (pgbouncer) compatibility
            connect_args = {"statement_cache_size": 0}
        _engine = create_async_engine(
            url,
            pool_pre_ping=True,
            connect_args=connect_args,
        )
    return _engine


def get_session_factory() -> async_sessionmaker[AsyncSession] | None:
    global _session_factory
    engine = get_engine()
    if engine is None:
        return None
    if _session_factory is None:
        _session_factory = async_sessionmaker(
            bind=engine,
            class_=AsyncSession,
            expire_on_commit=False,
        )
    return _session_factory


async def get_db_session() -> AsyncGenerator[AsyncSession, None]:
    factory = get_session_factory()
    if factory is None:
        raise AppError(
            503,
            "DATABASE_NOT_CONFIGURED",
            "Database connection is not configured.",
        )
    async with factory() as session:
        yield session


async def check_database_health() -> str:
    engine = get_engine()
    if engine is None:
        return "unconfigured"
    try:
        async with engine.connect() as conn:
            await conn.execute(text("SELECT 1"))
        return "connected"
    except Exception:
        return "unreachable"

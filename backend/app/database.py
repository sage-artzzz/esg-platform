from sqlalchemy import create_engine
from sqlalchemy.ext.declarative import declarative_base
from sqlalchemy.orm import sessionmaker
from sqlalchemy.ext.asyncio import create_async_engine, AsyncSession
import os

from app.config import settings

# Normalize URLs for async and sync engines
database_url = settings.DATABASE_URL
if database_url.startswith("postgresql+asyncpg://"):
    async_database_url = database_url
    sync_database_url = database_url.replace("postgresql+asyncpg://", "postgresql://", 1)
else:
    sync_database_url = database_url
    async_database_url = database_url.replace("postgresql://", "postgresql+asyncpg://", 1)

# For async operations
async_engine = create_async_engine(async_database_url, echo=False)
AsyncSessionLocal = sessionmaker(async_engine, class_=AsyncSession, expire_on_commit=False)

# For sync operations (migrations, etc.)
sync_engine = create_engine(sync_database_url, echo=False)
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=sync_engine)

# Back-compat alias used by main.py
engine = sync_engine

Base = declarative_base()


async def get_db():
    async with AsyncSessionLocal() as session:
        try:
            yield session
            await session.commit()
        except Exception:
            await session.rollback()
            raise
        finally:
            await session.close()


def get_sync_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()

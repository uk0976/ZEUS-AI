import uuid

from fastapi import APIRouter, Depends, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import Settings, get_settings
from app.core.dependencies import get_current_user, get_db
from app.core.security import AuthenticatedUser
from app.repositories import base as repo
from app.schemas.api import UploadedFileOut
from app.services.storage import delete_storage_object

router = APIRouter(prefix="/files", tags=["files"])


@router.get("", response_model=list[UploadedFileOut])
async def list_files(
    current_user: AuthenticatedUser = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> list[UploadedFileOut]:
    rows = await repo.list_uploaded_files(db, current_user.id)
    return [UploadedFileOut.model_validate(r) for r in rows]


@router.delete("/{file_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_file(
    file_id: uuid.UUID,
    current_user: AuthenticatedUser = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
    settings: Settings = Depends(get_settings),
) -> None:
    record = await repo.delete_uploaded_file_record(db, current_user.id, file_id)
    await delete_storage_object(settings, record.storage_path)

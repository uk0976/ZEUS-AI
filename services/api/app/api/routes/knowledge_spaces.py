import uuid

from fastapi import APIRouter, Depends, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.dependencies import get_current_user, get_db
from app.core.security import AuthenticatedUser
from app.repositories import base as repo
from app.schemas.api import (
    KnowledgeSpaceCreate,
    KnowledgeSpaceOut,
    KnowledgeSpaceUpdate,
)

router = APIRouter(prefix="/knowledge-spaces", tags=["knowledge-spaces"])


@router.get("", response_model=list[KnowledgeSpaceOut])
async def list_knowledge_spaces(
    current_user: AuthenticatedUser = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> list[KnowledgeSpaceOut]:
    rows = await repo.list_knowledge_spaces(db, current_user.id)
    return [KnowledgeSpaceOut.model_validate(r) for r in rows]


@router.post("", response_model=KnowledgeSpaceOut, status_code=status.HTTP_201_CREATED)
async def create_knowledge_space(
    payload: KnowledgeSpaceCreate,
    current_user: AuthenticatedUser = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> KnowledgeSpaceOut:
    space = await repo.create_knowledge_space(
        db,
        user_id=current_user.id,
        name=payload.name,
        description=payload.description,
    )
    return KnowledgeSpaceOut.model_validate(space)


@router.get("/{space_id}", response_model=KnowledgeSpaceOut)
async def get_knowledge_space(
    space_id: uuid.UUID,
    current_user: AuthenticatedUser = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> KnowledgeSpaceOut:
    space = await repo.get_owned_knowledge_space(db, current_user.id, space_id)
    return KnowledgeSpaceOut.model_validate(space)


@router.patch("/{space_id}", response_model=KnowledgeSpaceOut)
async def update_knowledge_space(
    space_id: uuid.UUID,
    payload: KnowledgeSpaceUpdate,
    current_user: AuthenticatedUser = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> KnowledgeSpaceOut:
    space = await repo.update_knowledge_space(
        db,
        user_id=current_user.id,
        space_id=space_id,
        name=payload.name,
        description=payload.description,
    )
    return KnowledgeSpaceOut.model_validate(space)


@router.delete("/{space_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_knowledge_space(
    space_id: uuid.UUID,
    current_user: AuthenticatedUser = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> None:
    await repo.delete_knowledge_space(db, current_user.id, space_id)

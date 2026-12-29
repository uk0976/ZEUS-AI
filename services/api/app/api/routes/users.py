from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.dependencies import get_current_user, get_db
from app.core.security import AuthenticatedUser
from app.repositories import base as repo
from app.schemas.api import ProfileOut, ProfileUpdate

router = APIRouter(prefix="/users", tags=["users"])


@router.get("/me", response_model=ProfileOut)
async def get_my_profile(
    current_user: AuthenticatedUser = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> ProfileOut:
    profile = await repo.get_or_create_profile(db, current_user.id)
    return ProfileOut(
        id=profile.id,
        email=current_user.email,
        display_name=profile.display_name,
        avatar_url=profile.avatar_url,
        role=profile.role,
        created_at=profile.created_at,
        updated_at=profile.updated_at,
    )


@router.patch("/me", response_model=ProfileOut)
async def update_my_profile(
    payload: ProfileUpdate,
    current_user: AuthenticatedUser = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> ProfileOut:
    profile = await repo.update_profile(
        db,
        user_id=current_user.id,
        display_name=payload.display_name,
        avatar_url=payload.avatar_url,
    )
    return ProfileOut(
        id=profile.id,
        email=current_user.email,
        display_name=profile.display_name,
        avatar_url=profile.avatar_url,
        role=profile.role,
        created_at=profile.created_at,
        updated_at=profile.updated_at,
    )

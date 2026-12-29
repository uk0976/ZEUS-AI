import uuid
from datetime import datetime, timezone

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.errors import AppError
from app.models.domain import (
    Conversation,
    KnowledgeSpace,
    Message,
    Profile,
    UploadedFile,
)


async def get_or_create_profile(
    db: AsyncSession,
    user_id: uuid.UUID,
) -> Profile:
    result = await db.execute(select(Profile).where(Profile.id == user_id))
    profile = result.scalar_one_or_none()
    if profile is None:
        profile = Profile(id=user_id, role="user")
        db.add(profile)
        await db.commit()
        await db.refresh(profile)
    return profile


async def update_profile(
    db: AsyncSession,
    user_id: uuid.UUID,
    display_name: str | None,
    avatar_url: str | None,
) -> Profile:
    profile = await get_or_create_profile(db, user_id)
    if display_name is not None:
        profile.display_name = display_name.strip() or None
    if avatar_url is not None:
        profile.avatar_url = avatar_url.strip() or None
    profile.updated_at = datetime.now(timezone.utc)
    await db.commit()
    await db.refresh(profile)
    return profile


async def list_conversations(
    db: AsyncSession,
    user_id: uuid.UUID,
) -> list[Conversation]:
    result = await db.execute(
        select(Conversation)
        .where(Conversation.user_id == user_id)
        .order_by(Conversation.updated_at.desc())
    )
    return list(result.scalars().all())


async def create_conversation(
    db: AsyncSession,
    user_id: uuid.UUID,
    title: str,
    knowledge_space_id: uuid.UUID | None = None,
) -> Conversation:
    if knowledge_space_id is not None:
        await get_owned_knowledge_space(db, user_id, knowledge_space_id)
    conv = Conversation(
        user_id=user_id,
        title=title.strip(),
        knowledge_space_id=knowledge_space_id,
    )
    db.add(conv)
    await db.commit()
    await db.refresh(conv)
    return conv


async def get_owned_conversation(
    db: AsyncSession,
    user_id: uuid.UUID,
    conversation_id: uuid.UUID,
) -> Conversation:
    result = await db.execute(
        select(Conversation).where(
            Conversation.id == conversation_id,
            Conversation.user_id == user_id,
        )
    )
    conv = result.scalar_one_or_none()
    if conv is None:
        raise AppError(404, "CONVERSATION_NOT_FOUND", "Conversation not found.")
    return conv


async def update_conversation(
    db: AsyncSession,
    user_id: uuid.UUID,
    conversation_id: uuid.UUID,
    title: str,
) -> Conversation:
    conv = await get_owned_conversation(db, user_id, conversation_id)
    conv.title = title.strip()
    conv.updated_at = datetime.now(timezone.utc)
    await db.commit()
    await db.refresh(conv)
    return conv


async def delete_conversation(
    db: AsyncSession,
    user_id: uuid.UUID,
    conversation_id: uuid.UUID,
) -> None:
    conv = await get_owned_conversation(db, user_id, conversation_id)
    await db.delete(conv)
    await db.commit()


async def list_messages(
    db: AsyncSession,
    user_id: uuid.UUID,
    conversation_id: uuid.UUID,
) -> list[Message]:
    await get_owned_conversation(db, user_id, conversation_id)
    result = await db.execute(
        select(Message)
        .where(
            Message.conversation_id == conversation_id,
            Message.user_id == user_id,
        )
        .order_by(Message.created_at.asc())
    )
    return list(result.scalars().all())


async def create_message(
    db: AsyncSession,
    user_id: uuid.UUID,
    conversation_id: uuid.UUID,
    role: str,
    content: str,
    model: str | None = None,
    provider: str | None = None,
) -> Message:
    conv = await get_owned_conversation(db, user_id, conversation_id)
    msg = Message(
        conversation_id=conv.id,
        user_id=user_id,
        role=role,
        content=content,
        model=model,
        provider=provider,
    )
    conv.updated_at = datetime.now(timezone.utc)
    db.add(msg)
    await db.commit()
    await db.refresh(msg)
    return msg


async def list_knowledge_spaces(
    db: AsyncSession,
    user_id: uuid.UUID,
) -> list[KnowledgeSpace]:
    result = await db.execute(
        select(KnowledgeSpace)
        .where(KnowledgeSpace.user_id == user_id)
        .order_by(KnowledgeSpace.updated_at.desc())
    )
    return list(result.scalars().all())


async def create_knowledge_space(
    db: AsyncSession,
    user_id: uuid.UUID,
    name: str,
    description: str | None = None,
) -> KnowledgeSpace:
    space = KnowledgeSpace(
        user_id=user_id,
        name=name.strip(),
        description=description.strip() if description else None,
    )
    db.add(space)
    await db.commit()
    await db.refresh(space)
    return space


async def get_owned_knowledge_space(
    db: AsyncSession,
    user_id: uuid.UUID,
    space_id: uuid.UUID,
) -> KnowledgeSpace:
    result = await db.execute(
        select(KnowledgeSpace).where(
            KnowledgeSpace.id == space_id,
            KnowledgeSpace.user_id == user_id,
        )
    )
    space = result.scalar_one_or_none()
    if space is None:
        raise AppError(404, "KNOWLEDGE_SPACE_NOT_FOUND", "Knowledge space not found.")
    return space


async def update_knowledge_space(
    db: AsyncSession,
    user_id: uuid.UUID,
    space_id: uuid.UUID,
    name: str | None,
    description: str | None,
) -> KnowledgeSpace:
    space = await get_owned_knowledge_space(db, user_id, space_id)
    if name is not None:
        space.name = name.strip()
    if description is not None:
        space.description = description.strip() or None
    space.updated_at = datetime.now(timezone.utc)
    await db.commit()
    await db.refresh(space)
    return space


async def delete_knowledge_space(
    db: AsyncSession,
    user_id: uuid.UUID,
    space_id: uuid.UUID,
) -> None:
    space = await get_owned_knowledge_space(db, user_id, space_id)
    await db.delete(space)
    await db.commit()


async def list_uploaded_files(
    db: AsyncSession,
    user_id: uuid.UUID,
) -> list[UploadedFile]:
    result = await db.execute(
        select(UploadedFile)
        .where(UploadedFile.user_id == user_id)
        .order_by(UploadedFile.created_at.desc())
    )
    return list(result.scalars().all())


async def get_owned_file(
    db: AsyncSession,
    user_id: uuid.UUID,
    file_id: uuid.UUID,
) -> UploadedFile:
    result = await db.execute(
        select(UploadedFile).where(
            UploadedFile.id == file_id,
            UploadedFile.user_id == user_id,
        )
    )
    record = result.scalar_one_or_none()
    if record is None:
        raise AppError(404, "FILE_NOT_FOUND", "File not found.")
    return record


async def delete_uploaded_file_record(
    db: AsyncSession,
    user_id: uuid.UUID,
    file_id: uuid.UUID,
) -> UploadedFile:
    record = await get_owned_file(db, user_id, file_id)
    await db.delete(record)
    await db.commit()
    return record

import re
import uuid

import httpx

from app.core.config import Settings
from app.core.errors import AppError

ALLOWED_MIME_TYPES: set[str] = {
    "application/pdf",
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    "text/plain",
    "text/csv",
    "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    "image/png",
    "image/jpeg",
    "image/webp",
    "video/mp4",
    "video/quicktime",
    "video/webm",
}

_SAFE_FILENAME_RE = re.compile(r"[^A-Za-z0-9._-]+")


def sanitize_filename(filename: str) -> str:
    base = filename.rsplit("/", 1)[-1].rsplit("\\", 1)[-1].strip()
    cleaned = _SAFE_FILENAME_RE.sub("_", base).strip("._")
    return cleaned[:120] or "upload.bin"


def build_user_storage_path(user_id: uuid.UUID, file_id: uuid.UUID, filename: str) -> str:
    safe_name = sanitize_filename(filename)
    return f"users/{user_id}/uploads/{file_id}/{safe_name}"


def validate_file_metadata(
    filename: str,
    mime_type: str,
    file_size: int,
    max_bytes: int,
) -> None:
    if not filename.strip():
        raise AppError(400, "INVALID_FILENAME", "Filename cannot be empty.")
    if file_size <= 0:
        raise AppError(400, "EMPTY_FILE", "Uploaded file cannot be empty.")
    if file_size > max_bytes:
        raise AppError(
            413,
            "FILE_TOO_LARGE",
            f"File exceeds maximum allowed size of {max_bytes} bytes.",
        )
    if mime_type not in ALLOWED_MIME_TYPES:
        raise AppError(
            415,
            "UNSUPPORTED_MEDIA_TYPE",
            f"Unsupported file MIME type: {mime_type}",
        )


async def delete_storage_object(settings: Settings, storage_path: str) -> None:
    """Delete an object from Supabase private storage if service credentials are configured."""
    if not settings.supabase_url or not settings.supabase_service_role_key:
        return

    url = (
        f"{settings.supabase_url.rstrip('/')}/storage/v1/object/"
        f"{settings.supabase_storage_bucket}/{storage_path}"
    )
    headers = {
        "Authorization": f"Bearer {settings.supabase_service_role_key}",
        "apikey": settings.supabase_service_role_key,
    }
    async with httpx.AsyncClient(timeout=10.0) as client:
        resp = await client.delete(url, headers=headers)
        if resp.status_code not in (200, 204, 404):
            raise AppError(
                502,
                "STORAGE_DELETE_FAILED",
                "Failed to remove file from private storage.",
            )

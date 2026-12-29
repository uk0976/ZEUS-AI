import uuid

import pytest
from httpx import ASGITransport, AsyncClient

from app.core.config import Settings, get_settings
from app.core.errors import AppError
from app.main import create_app
from app.models.domain import UploadedFile
from app.services.storage import build_user_storage_path, validate_file_metadata
from tests.conftest import mint_jwt


@pytest.mark.asyncio
async def test_health_endpoint(client: AsyncClient) -> None:
    resp = await client.get("/health")
    assert resp.status_code == 200
    body = resp.json()
    assert body["status"] in {"ok", "degraded"}
    assert body["environment"] == "test"
    assert body["auth_configured"] is True


@pytest.mark.asyncio
async def test_missing_and_invalid_authentication(client: AsyncClient) -> None:
    # Missing token
    resp = await client.get("/api/v1/users/me")
    assert resp.status_code == 401
    assert resp.json()["error"]["code"] == "MISSING_TOKEN"

    # Malformed token
    resp = await client.get(
        "/api/v1/users/me",
        headers={"Authorization": "Bearer not-a-jwt"},
    )
    assert resp.status_code == 401
    assert resp.json()["error"]["code"] == "INVALID_TOKEN"

    # Wrong signature
    bad_token = mint_jwt(uuid.uuid4(), secret="wrong-secret-key-at-least-32-bytes")
    resp = await client.get(
        "/api/v1/users/me",
        headers={"Authorization": f"Bearer {bad_token}"},
    )
    assert resp.status_code == 401
    assert resp.json()["error"]["code"] == "INVALID_TOKEN"

    # Expired token
    expired_token = mint_jwt(uuid.uuid4(), expired=True)
    resp = await client.get(
        "/api/v1/users/me",
        headers={"Authorization": f"Bearer {expired_token}"},
    )
    assert resp.status_code == 401
    assert resp.json()["error"]["code"] == "TOKEN_EXPIRED"


@pytest.mark.asyncio
async def test_profile_get_and_update(client: AsyncClient) -> None:
    user_id = uuid.uuid4()
    headers = {"Authorization": f"Bearer {mint_jwt(user_id, email='alice@zeus.dev')}"}

    resp = await client.get("/api/v1/users/me", headers=headers)
    assert resp.status_code == 200
    data = resp.json()
    assert data["id"] == str(user_id)
    assert data["email"] == "alice@zeus.dev"
    assert data["role"] == "user"

    patch_resp = await client.patch(
        "/api/v1/users/me",
        headers=headers,
        json={"display_name": "Alice"},
    )
    assert patch_resp.status_code == 200
    assert patch_resp.json()["display_name"] == "Alice"


@pytest.mark.asyncio
async def test_conversations_messages_and_two_user_isolation(client: AsyncClient) -> None:
    user_a = uuid.uuid4()
    user_b = uuid.uuid4()
    headers_a = {"Authorization": f"Bearer {mint_jwt(user_a, email='a@zeus.dev')}"}
    headers_b = {"Authorization": f"Bearer {mint_jwt(user_b, email='b@zeus.dev')}"}

    # User A creates a conversation
    create_resp = await client.post(
        "/api/v1/conversations",
        headers=headers_a,
        json={"title": "Private Notes"},
    )
    assert create_resp.status_code == 201
    conv_id = create_resp.json()["id"]
    assert create_resp.json()["user_id"] == str(user_a)

    # User A persists a message (no fake AI response generated)
    msg_resp = await client.post(
        f"/api/v1/conversations/{conv_id}/messages",
        headers=headers_a,
        json={"role": "user", "content": "Hello ZEUS"},
    )
    assert msg_resp.status_code == 201
    assert msg_resp.json()["content"] == "Hello ZEUS"

    list_msgs = await client.get(
        f"/api/v1/conversations/{conv_id}/messages",
        headers=headers_a,
    )
    assert list_msgs.status_code == 200
    assert len(list_msgs.json()) == 1

    # User B cannot list, read, update, delete, or post to User A's conversation
    assert (await client.get("/api/v1/conversations", headers=headers_b)).json() == []
    assert (
        await client.get(f"/api/v1/conversations/{conv_id}", headers=headers_b)
    ).status_code == 404
    assert (
        await client.patch(
            f"/api/v1/conversations/{conv_id}",
            headers=headers_b,
            json={"title": "Hijacked"},
        )
    ).status_code == 404
    assert (
        await client.get(
            f"/api/v1/conversations/{conv_id}/messages", headers=headers_b
        )
    ).status_code == 404
    assert (
        await client.post(
            f"/api/v1/conversations/{conv_id}/messages",
            headers=headers_b,
            json={"role": "user", "content": "Inject"},
        )
    ).status_code == 404
    assert (
        await client.delete(f"/api/v1/conversations/{conv_id}", headers=headers_b)
    ).status_code == 404

    # User A deletes own conversation
    assert (
        await client.delete(f"/api/v1/conversations/{conv_id}", headers=headers_a)
    ).status_code == 204


@pytest.mark.asyncio
async def test_knowledge_space_and_file_isolation(
    client: AsyncClient,
    test_session_factory,
) -> None:
    user_a = uuid.uuid4()
    user_b = uuid.uuid4()
    headers_a = {"Authorization": f"Bearer {mint_jwt(user_a)}"}
    headers_b = {"Authorization": f"Bearer {mint_jwt(user_b)}"}

    space_resp = await client.post(
        "/api/v1/knowledge-spaces",
        headers=headers_a,
        json={"name": "Research", "description": "Private papers"},
    )
    assert space_resp.status_code == 201
    space_id = space_resp.json()["id"]

    assert (
        await client.get(f"/api/v1/knowledge-spaces/{space_id}", headers=headers_b)
    ).status_code == 404

    # Seed file record owned by user_a
    file_id = uuid.uuid4()
    async with test_session_factory() as session:
        session.add(
            UploadedFile(
                id=file_id,
                user_id=user_a,
                knowledge_space_id=uuid.UUID(space_id),
                filename="spec.pdf",
                storage_path=build_user_storage_path(user_a, file_id, "spec.pdf"),
                mime_type="application/pdf",
                file_size=1024,
                processing_status="pending",
            )
        )
        await session.commit()

    assert len((await client.get("/api/v1/files", headers=headers_a)).json()) == 1
    assert (await client.get("/api/v1/files", headers=headers_b)).json() == []
    assert (
        await client.delete(f"/api/v1/files/{file_id}", headers=headers_b)
    ).status_code == 404
    assert (
        await client.delete(f"/api/v1/files/{file_id}", headers=headers_a)
    ).status_code == 204


@pytest.mark.asyncio
async def test_unconfigured_database_returns_safe_503() -> None:
    app = create_app()
    unconfigured = Settings(
        app_env="test",
        supabase_url="https://example.supabase.co",
        supabase_jwt_secret="test-only-hs256-secret-key-min-32-bytes-long",
        database_url="",
    )
    app.dependency_overrides[get_settings] = lambda: unconfigured

    token = mint_jwt(
        uuid.uuid4(),
        secret=unconfigured.supabase_jwt_secret,
    )

    async with AsyncClient(
        transport=ASGITransport(app=app),
        base_url="http://testserver",
    ) as ac:
        resp = await ac.get(
            "/api/v1/conversations",
            headers={"Authorization": f"Bearer {token}"},
        )
        assert resp.status_code == 503
        assert resp.json()["error"]["code"] == "DATABASE_NOT_CONFIGURED"


def test_storage_path_and_validation() -> None:
    uid = uuid.uuid4()
    fid = uuid.uuid4()
    path = build_user_storage_path(uid, fid, "../../evil name?.pdf")
    assert path.startswith(f"users/{uid}/uploads/{fid}/")
    assert ".." not in path

    validate_file_metadata("doc.pdf", "application/pdf", 2048, 10_000)

    with pytest.raises(AppError) as exc_info:
        validate_file_metadata("bad.exe", "application/x-msdownload", 100, 10_000)
    assert exc_info.value.status_code == 415

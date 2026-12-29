import uuid
from dataclasses import dataclass
from functools import lru_cache

import jwt
from jwt import PyJWKClient

from app.core.config import Settings, get_settings
from app.core.errors import AppError


@dataclass(frozen=True)
class AuthenticatedUser:
    """Verified identity extracted strictly from a validated Supabase JWT."""

    id: uuid.UUID
    email: str | None = None
    role: str = "authenticated"


@lru_cache
def _get_jwks_client(jwks_url: str) -> PyJWKClient:
    return PyJWKClient(jwks_url, cache_keys=True)


def verify_supabase_token(
    token: str,
    settings: Settings | None = None,
) -> AuthenticatedUser:
    """Verify a Supabase Auth JWT via JWKS (RS256/ES256) or HS256 secret."""
    cfg = settings or get_settings()

    if not token or not token.strip():
        raise AppError(401, "MISSING_TOKEN", "Authentication token is required.")

    try:
        header = jwt.get_unverified_header(token)
        alg = str(header.get("alg", ""))
    except jwt.InvalidTokenError as exc:
        raise AppError(401, "INVALID_TOKEN", "Malformed authentication token.") from exc

    payload: dict[str, object]
    try:
        if alg == "HS256":
            if not cfg.supabase_jwt_secret:
                raise AppError(
                    503,
                    "AUTH_NOT_CONFIGURED",
                    "Supabase JWT secret is not configured on the server.",
                )
            payload = jwt.decode(
                token,
                cfg.supabase_jwt_secret,
                algorithms=["HS256"],
                audience="authenticated",
            )
        elif alg in {"RS256", "ES256"}:
            if not cfg.supabase_url:
                raise AppError(
                    503,
                    "AUTH_NOT_CONFIGURED",
                    "Supabase URL is not configured on the server.",
                )
            jwks_url = f"{cfg.supabase_url.rstrip('/')}/auth/v1/.well-known/jwks.json"
            signing_key = _get_jwks_client(jwks_url).get_signing_key_from_jwt(token)
            payload = jwt.decode(
                token,
                signing_key.key,
                algorithms=[alg],
                audience="authenticated",
            )
        else:
            raise AppError(401, "INVALID_TOKEN", "Unsupported token algorithm.")
    except AppError:
        raise
    except jwt.ExpiredSignatureError as exc:
        raise AppError(401, "TOKEN_EXPIRED", "Authentication token has expired.") from exc
    except jwt.InvalidTokenError as exc:
        raise AppError(401, "INVALID_TOKEN", "Invalid authentication token.") from exc

    sub = payload.get("sub")
    if not isinstance(sub, str):
        raise AppError(401, "INVALID_TOKEN", "Token subject claim is missing.")

    try:
        user_uuid = uuid.UUID(sub)
    except ValueError as exc:
        raise AppError(401, "INVALID_TOKEN", "Token subject claim is invalid.") from exc

    email = payload.get("email")
    return AuthenticatedUser(
        id=user_uuid,
        email=email if isinstance(email, str) else None,
        role=str(payload.get("role") or "authenticated"),
    )

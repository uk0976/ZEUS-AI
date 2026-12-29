# ZEUS AI — Security Implementation Status (Stage 3)

## Implemented Controls

- **CORS Restriction:** FastAPI `CORSMiddleware` allows only origins listed in `CORS_ALLOWED_ORIGINS` (default `http://localhost:3000`).
- **JWT Validation:** Missing, malformed, expired, and invalid-signature tokens return structured `401` JSON errors (`MISSING_TOKEN`, `INVALID_TOKEN`, `TOKEN_EXPIRED`).
- **User Isolation (Defense in Depth):**
  - Repository queries filter every read/write/delete by `user_id == current_user.id`.
  - PostgreSQL `FORCE ROW LEVEL SECURITY` policies enforce `auth.uid() = user_id` (and parent conversation ownership for `messages`).
  - Verified with two-user automated isolation tests in `services/api/tests/test_stage3_api.py`.
- **Safe Error Handling:** Global exception handlers return `{ error: { code, message, request_id, details } }` and never expose stack traces, DB credentials, or secrets.
- **Secret Hygiene:** `SUPABASE_SERVICE_ROLE_KEY`, `SUPABASE_JWT_SECRET`, and `DATABASE_URL` exist only on the backend (`Field(repr=False)` in `Settings`). Frontend uses only `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY`.
- **Upload Validation:** `services/storage.py` enforces MIME allowlists, size limits, filename sanitization, and `users/{user_id}/uploads/{file_id}/...` paths.

## Deferred to Later Stages

- **Rate Limiting:** Redis-backed per-user and per-IP rate limiting is planned for Stage 6/11 (or via reverse-proxy/Upstash when deployed).
- **Live Supabase RLS Integration Test:** Local `pytest` verifies app-level isolation on SQLite; live Postgres RLS verification runs once Supabase credentials are configured in `.env`.

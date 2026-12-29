# ZEUS AI — Backend Architecture (Stage 3)

> **Status:** Implemented (Stage 3 Foundation)  
> **Service Root:** `services/api/` (Python 3.14 + FastAPI + SQLAlchemy 2.0 Async + Alembic)

---

## 1. Directory Structure

```text
services/api/
├── alembic.ini
├── alembic/
│   ├── env.py
│   └── versions/
│       └── 0001_stage3_core_schema_and_rls.py
├── app/
│   ├── main.py                      # FastAPI app, CORS, exception handlers, router mounting
│   ├── core/
│   │   ├── config.py                # Pydantic Settings (APP_ENV, CORS, Supabase, DB, upload limits)
│   │   ├── security.py              # Supabase JWT verification (JWKS RS256/ES256 + HS256)
│   │   ├── dependencies.py          # get_current_user, get_db FastAPI dependencies
│   │   └── errors.py                # Standard error envelope + request ID middleware
│   ├── database/
│   │   └── session.py               # Async SQLAlchemy engine (pgbouncer-safe) & health check
│   ├── models/
│   │   └── domain.py                # Profile, KnowledgeSpace, Conversation, Message, UploadedFile, UserMemory
│   ├── schemas/
│   │   └── api.py                   # Pydantic v2 request/response schemas
│   ├── repositories/
│   │   └── base.py                  # User-scoped async SQLAlchemy queries
│   ├── services/
│   │   └── storage.py               # Filename sanitization, user paths, MIME/size validation, storage delete
│   └── api/routes/
│       ├── health.py                # GET /health
│       ├── users.py                 # GET/PATCH /api/v1/users/me
│       ├── conversations.py         # Conversations & message persistence endpoints
│       ├── knowledge_spaces.py      # Knowledge Spaces CRUD endpoints
│       └── files.py                 # Uploaded file metadata list & delete endpoints
├── supabase/
│   └── rls_and_storage.sql          # Private storage bucket + storage.objects RLS policies
├── tests/
│   ├── conftest.py
│   └── test_stage3_api.py
├── .env.example
├── pytest.ini
├── requirements.txt
└── README.md
```

---

## 2. Key Design Decisions

- **Async SQLAlchemy + `asyncpg`:** Configured with `statement_cache_size=0` for compatibility with Supabase's transaction pooler (PgBouncer).
- **Graceful Degradation:** If `DATABASE_URL` or Supabase credentials are unconfigured or unreachable, startup succeeds and protected routes return structured `503` JSON errors without leaking credentials or stack traces.
- **No AI Generation Yet:** Stage 3 `POST /api/v1/conversations/{id}/messages` persists messages only; AI model adapters connect in Stage 4.

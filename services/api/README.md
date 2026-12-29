# ZEUS AI Backend (`services/api`)

FastAPI backend for Stage 3: Supabase Auth JWT verification, PostgreSQL + Alembic migrations, Row Level Security (RLS), and core user-isolated CRUD endpoints.

## Local Setup

1. Create and activate the virtual environment:
   ```powershell
   cd services/api
   python -m venv .venv
   .\.venv\Scripts\Activate.ps1
   pip install -r requirements.txt
   ```
2. Copy `.env.example` to `.env` and fill in your Supabase development credentials (`SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `SUPABASE_JWT_SECRET`, `DATABASE_URL`).
3. Run database migrations:
   ```powershell
   alembic upgrade head
   ```
4. Apply private storage bucket & storage RLS policies from `supabase/rls_and_storage.sql` in the Supabase SQL Editor.
5. Start the API server:
   ```powershell
   uvicorn app.main:app --reload --port 8000
   ```

## Running Tests

```powershell
pytest -v
```

# ZEUS AI — Authentication Implementation (Stage 3)

## 1. Architecture

- **Identity Provider:** Supabase Auth (`@supabase/supabase-js` on the Next.js frontend).
- **Backend Verification:** FastAPI `get_current_user` dependency (`services/api/app/core/dependencies.py` -> `verify_supabase_token` in `security.py`) validates every protected `/api/v1/*` request.
- **Supported JWT Algorithms:**
  - `RS256` / `ES256` via Supabase JWKS (`{SUPABASE_URL}/auth/v1/.well-known/jwks.json`, cached with `PyJWKClient`).
  - `HS256` via `SUPABASE_JWT_SECRET` (legacy/local Supabase projects).
- **Zero Trust:** `user_id` is extracted strictly from the verified JWT `sub` claim (`aud="authenticated"`). Client-supplied user IDs are never accepted.

## 2. Frontend Integration

- `apps/web/src/lib/auth/supabaseClient.ts`: Creates the browser Supabase client using `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY`.
- `apps/web/src/components/providers/AuthProvider.tsx`: Tracks active session, `accessToken`, and `signOut()`, subscribing to `onAuthStateChange`.
- Connected pages: `/login`, `/register`, `/forgot-password`, `/profile`, `AppShell` header, and `Sidebar`.

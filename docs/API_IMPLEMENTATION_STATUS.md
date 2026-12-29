# ZEUS AI — API Implementation Status (Stage 3)

## Implemented Endpoints

| Method | Path | Auth | Behavior |
|---|---|---|---|
| `GET` | `/health` | Public | Returns service status, `environment`, `database` (`connected` / `unconfigured` / `unreachable`), and `auth_configured`. |
| `GET` | `/api/v1/users/me` | Bearer JWT | Fetches or lazily creates the authenticated user's `profiles` row. |
| `PATCH` | `/api/v1/users/me` | Bearer JWT | Updates `display_name` and `avatar_url` (role is server-managed). |
| `GET` | `/api/v1/conversations` | Bearer JWT | Lists conversations owned by `current_user.id`. |
| `POST` | `/api/v1/conversations` | Bearer JWT | Creates a new conversation (validates `knowledge_space_id` ownership if provided). |
| `GET` | `/api/v1/conversations/{id}` | Bearer JWT | Returns owned conversation (`404` otherwise). |
| `PATCH` | `/api/v1/conversations/{id}` | Bearer JWT | Renames owned conversation. |
| `DELETE` | `/api/v1/conversations/{id}` | Bearer JWT | Deletes owned conversation and cascades messages. |
| `GET` | `/api/v1/conversations/{id}/messages` | Bearer JWT | Lists persisted messages in chronological order. |
| `POST` | `/api/v1/conversations/{id}/messages` | Bearer JWT | Persists a message only (no AI generation yet). |
| `GET` | `/api/v1/knowledge-spaces` | Bearer JWT | Lists owned knowledge spaces. |
| `POST` | `/api/v1/knowledge-spaces` | Bearer JWT | Creates a knowledge space. |
| `GET` | `/api/v1/knowledge-spaces/{id}` | Bearer JWT | Returns owned knowledge space. |
| `PATCH` | `/api/v1/knowledge-spaces/{id}` | Bearer JWT | Updates owned knowledge space. |
| `DELETE` | `/api/v1/knowledge-spaces/{id}` | Bearer JWT | Deletes owned knowledge space. |
| `GET` | `/api/v1/files` | Bearer JWT | Lists owned uploaded file metadata records. |
| `DELETE` | `/api/v1/files/{id}` | Bearer JWT | Deletes owned file metadata and removes object from private Supabase Storage if configured. |

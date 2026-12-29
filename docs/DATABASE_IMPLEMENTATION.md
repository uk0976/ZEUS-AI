# ZEUS AI — Database Implementation (Stage 3)

## 1. Migration & Schema

Initial migration: `services/api/alembic/versions/0001_stage3_core_schema_and_rls.py`

- Enables `CREATE EXTENSION IF NOT EXISTS vector;` (`pgvector`) for future Stage 6 RAG without locking an arbitrary embedding dimension before the embedding model is finalized.
- Creates 6 core tables with UUID primary keys, foreign keys, indexes, and UTC timestamps:
  1. `profiles` (`id`, `display_name`, `avatar_url`, `role` defaulting to `'user'`, `created_at`, `updated_at`)
  2. `knowledge_spaces` (`id`, `user_id`, `name`, `description`, `created_at`, `updated_at`)
  3. `conversations` (`id`, `user_id`, `knowledge_space_id`, `title`, `created_at`, `updated_at`)
  4. `messages` (`id`, `conversation_id` FK `ON DELETE CASCADE`, `user_id`, `role`, `content`, `model`, `provider`, `created_at`)
  5. `uploaded_files` (`id`, `user_id`, `knowledge_space_id` FK `ON DELETE SET NULL`, `filename`, `storage_path` UNIQUE, `mime_type`, `file_size`, `processing_status`, `created_at`)
  6. `user_memory` (`id`, `user_id`, `memory_content`, `memory_type`, `created_at`, `updated_at`)

## 2. Row Level Security (RLS)

Every table above has `ENABLE ROW LEVEL SECURITY` and `FORCE ROW LEVEL SECURITY` enabled in the migration:
- `profiles`: `auth.uid() = id`
- `knowledge_spaces`, `conversations`, `uploaded_files`, `user_memory`: `auth.uid() = user_id`
- `messages`: enforces both `auth.uid() = user_id` **and** parent ownership via `EXISTS (SELECT 1 FROM conversations c WHERE c.id = messages.conversation_id AND c.user_id = auth.uid())`.

## 3. Private Storage

`services/api/supabase/rls_and_storage.sql` creates the private bucket `zeus-private-uploads` (`public = false`) and scopes `storage.objects` `SELECT`, `INSERT`, and `DELETE` policies to `users/<auth.uid()>/...`.

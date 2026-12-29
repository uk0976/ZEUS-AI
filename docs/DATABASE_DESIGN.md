# ZEUS AI — Database Design & Ownership Strategy

> **Status:** Stage 1 Approved Baseline (Updated with Confirmed Product Decisions)  
> **Engine:** PostgreSQL 16+ with `pgvector` and `pg_trgm` (Free Cloud Supabase Dev + Docker-compatible)  
> **Security Model:** Public Multi-User Isolation (`user_id` ownership + PostgreSQL RLS + future `admin` role)

---

## 1. Entity-Relationship Overview

```mermaid
erDiagram
    PROFILES ||--o{ CONVERSATIONS : owns
    PROFILES ||--o{ KNOWLEDGE_SPACES : owns
    PROFILES ||--o{ ATTACHMENTS : owns
    PROFILES ||--o{ DOCUMENTS : owns
    PROFILES ||--o{ MEMORIES : owns
    PROFILES ||--o{ GENERATED_ASSETS : owns
    PROFILES ||--o{ USAGE_EVENTS : incurs

    KNOWLEDGE_SPACES ||--o{ CONVERSATIONS : groups
    KNOWLEDGE_SPACES ||--o{ DOCUMENTS : contains

    CONVERSATIONS ||--o{ MESSAGES : contains
    MESSAGES ||--o{ MESSAGE_ATTACHMENTS : links
    ATTACHMENTS ||--o{ MESSAGE_ATTACHMENTS : attached_to
    MESSAGES ||--o{ TOOL_RUNS : triggers
    MESSAGES ||--o{ GENERATED_ASSETS : produces

    ATTACHMENTS ||--o| DOCUMENTS : ingested_as
    DOCUMENTS ||--o{ DOCUMENT_CHUNKS : split_into
```

---

## 2. Core Tables & Schema Specification

> **Identity Note:** When using Supabase Auth, `user_id` references `auth.users(id) ON DELETE CASCADE`. All application tables live in the `public` schema (or dedicated `zeus` schema) with explicit `user_id UUID NOT NULL` ownership.

### 2.1 `profiles`
Stores user role, preferences, theme, default model/voice settings, and user-controlled retention flags.
- `id` `UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE`
- `role` `TEXT NOT NULL DEFAULT 'user' CHECK (role IN ('user', 'admin'))` *(enables future admin capability; never writable by client)*
- `display_name` `TEXT`
- `avatar_url` `TEXT`
- `theme` `TEXT NOT NULL DEFAULT 'dark'` (`'dark' | 'light' | 'system'`)
- `preferred_provider` `TEXT` (`'gemini' | 'groq' | ...`)
- `preferred_model` `TEXT`
- `voice_preferences` `JSONB NOT NULL DEFAULT '{}'::jsonb` (voice ID, speed, auto-save transcripts)
- `memory_enabled` `BOOLEAN NOT NULL DEFAULT true`
- `retention_days` `INTEGER` (`NULL` = user-controlled indefinite retention until user deletes)
- `created_at` `TIMESTAMPTZ NOT NULL DEFAULT now()`
- `updated_at` `TIMESTAMPTZ NOT NULL DEFAULT now()`

### 2.2 `knowledge_spaces` (Projects / Workspaces — Stage 5/6+)
- `id` `UUID PRIMARY KEY DEFAULT gen_random_uuid()`
- `user_id` `UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE`
- `name` `TEXT NOT NULL`
- `description` `TEXT`
- `system_instructions` `TEXT`
- `created_at` `TIMESTAMPTZ NOT NULL DEFAULT now()`
- `updated_at` `TIMESTAMPTZ NOT NULL DEFAULT now()`
- **Indexes:** `(user_id, updated_at DESC)`

### 2.3 `conversations`
- `id` `UUID PRIMARY KEY DEFAULT gen_random_uuid()`
- `user_id` `UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE`
- `knowledge_space_id` `UUID REFERENCES knowledge_spaces(id) ON DELETE SET NULL`
- `title` `TEXT NOT NULL DEFAULT 'New Chat'`
- `summary` `TEXT` (rolling conversation summary for long chats)
- `is_archived` `BOOLEAN NOT NULL DEFAULT false`
- `last_message_at` `TIMESTAMPTZ NOT NULL DEFAULT now()`
- `created_at` `TIMESTAMPTZ NOT NULL DEFAULT now()`
- `updated_at` `TIMESTAMPTZ NOT NULL DEFAULT now()`
- **Indexes:** `(user_id, is_archived, last_message_at DESC)`, GIN index on `to_tsvector('english', title)` for fast title search.

### 2.4 `messages`
- `id` `UUID PRIMARY KEY DEFAULT gen_random_uuid()`
- `conversation_id` `UUID NOT NULL REFERENCES conversations(id) ON DELETE CASCADE`
- `user_id` `UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE`
- `role` `TEXT NOT NULL CHECK (role IN ('user', 'assistant', 'system', 'tool'))`
- `content` `TEXT NOT NULL DEFAULT ''`
- `status` `TEXT NOT NULL DEFAULT 'completed'` (`'streaming' | 'completed' | 'stopped' | 'error'`)
- `provider` `TEXT`
- `model` `TEXT`
- `citations` `JSONB NOT NULL DEFAULT '[]'::jsonb` (`[{document_id, file_name, page, chunk_id, score}]`)
- `token_usage` `JSONB` (`{input_tokens, output_tokens}`)
- `parent_message_id` `UUID REFERENCES messages(id) ON DELETE SET NULL` (supports edit/regenerate branching)
- `created_at` `TIMESTAMPTZ NOT NULL DEFAULT now()`
- **Indexes:** `(conversation_id, created_at ASC)`, `(user_id, created_at DESC)`, GIN full-text index on `to_tsvector('english', content)` for message search.

### 2.5 `attachments`
Tracks every uploaded file (document, image, video) in private object storage.
- `id` `UUID PRIMARY KEY DEFAULT gen_random_uuid()`
- `user_id` `UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE`
- `storage_bucket` `TEXT NOT NULL`
- `storage_path` `TEXT NOT NULL UNIQUE` (`users/{user_id}/uploads/{id}/{safe_filename}`)
- `original_filename` `TEXT NOT NULL`
- `mime_type` `TEXT NOT NULL`
- `file_category` `TEXT NOT NULL CHECK (file_category IN ('document', 'image', 'video'))`
- `byte_size` `BIGINT NOT NULL CHECK (byte_size > 0)`
- `sha256_hash` `TEXT NOT NULL` (deduplication & integrity)
- `processing_status` `TEXT NOT NULL DEFAULT 'queued'` (`'queued' | 'processing' | 'ready' | 'failed'`)
- `error_message` `TEXT`
- `media_metadata` `JSONB NOT NULL DEFAULT '{}'::jsonb` (e.g., `width`, `height`, `duration_sec`, `page_count`, `ocr_used`)
- `derived_text` `TEXT` (e.g., video transcript or image OCR summary)
- `created_at` `TIMESTAMPTZ NOT NULL DEFAULT now()`
- `updated_at` `TIMESTAMPTZ NOT NULL DEFAULT now()`
- **Indexes:** `(user_id, created_at DESC)`, `(user_id, sha256_hash)`

### 2.6 `message_attachments`
Many-to-many join linking attachments to specific messages.
- `message_id` `UUID NOT NULL REFERENCES messages(id) ON DELETE CASCADE`
- `attachment_id` `UUID NOT NULL REFERENCES attachments(id) ON DELETE CASCADE`
- `PRIMARY KEY (message_id, attachment_id)`

### 2.7 `documents` & `document_chunks` (RAG)
**`documents`:**
- `id` `UUID PRIMARY KEY DEFAULT gen_random_uuid()`
- `user_id` `UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE`
- `attachment_id` `UUID REFERENCES attachments(id) ON DELETE CASCADE`
- `knowledge_space_id` `UUID REFERENCES knowledge_spaces(id) ON DELETE SET NULL`
- `title` `TEXT NOT NULL`
- `ingestion_status` `TEXT NOT NULL DEFAULT 'pending'` (`'pending' | 'indexing' | 'ready' | 'failed'`)
- `embedding_model` `TEXT NOT NULL`
- `embedding_dim` `INTEGER NOT NULL`
- `chunk_count` `INTEGER NOT NULL DEFAULT 0`
- `error_message` `TEXT`
- `indexed_at` `TIMESTAMPTZ`
- `created_at` `TIMESTAMPTZ NOT NULL DEFAULT now()`

**`document_chunks`:**
- `id` `UUID PRIMARY KEY DEFAULT gen_random_uuid()`
- `document_id` `UUID NOT NULL REFERENCES documents(id) ON DELETE CASCADE`
- `user_id` `UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE`
- `knowledge_space_id` `UUID REFERENCES knowledge_spaces(id) ON DELETE SET NULL`
- `chunk_index` `INTEGER NOT NULL`
- `content` `TEXT NOT NULL`
- `content_tsv` `TSVECTOR GENERATED ALWAYS AS (to_tsvector('english', content)) STORED`
- `embedding` `VECTOR(768)` *(exact dimension locked to chosen `EmbeddingProvider`; e.g., 768 for Gemini `text-embedding-004` or 1536 for OpenAI `text-embedding-3-small`)*
- `metadata` `JSONB NOT NULL DEFAULT '{}'::jsonb` (`{page_number, section_title, char_start, char_end}`)
- `created_at` `TIMESTAMPTZ NOT NULL DEFAULT now()`
- **Indexes:**
  - `CREATE INDEX idx_chunks_user_doc ON document_chunks (user_id, document_id);`
  - `CREATE INDEX idx_chunks_embedding_hnsw ON document_chunks USING hnsw (embedding vector_cosine_ops);`
  - `CREATE INDEX idx_chunks_tsv_gin ON document_chunks USING gin (content_tsv);`

### 2.8 `memories`
User-approved long-term memories (Stage 5).
- `id` `UUID PRIMARY KEY DEFAULT gen_random_uuid()`
- `user_id` `UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE`
- `content` `TEXT NOT NULL`
- `category` `TEXT NOT NULL DEFAULT 'preference'` (`'preference' | 'fact' | 'instruction'`)
- `source_conversation_id` `UUID REFERENCES conversations(id) ON DELETE SET NULL`
- `is_active` `BOOLEAN NOT NULL DEFAULT true`
- `created_at` `TIMESTAMPTZ NOT NULL DEFAULT now()`
- `updated_at` `TIMESTAMPTZ NOT NULL DEFAULT now()`
- **Indexes:** `(user_id, is_active, updated_at DESC)`

### 2.9 `generated_assets`
Generated images/media (Stage 9).
- `id` `UUID PRIMARY KEY DEFAULT gen_random_uuid()`
- `user_id` `UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE`
- `conversation_id` `UUID REFERENCES conversations(id) ON DELETE SET NULL`
- `message_id` `UUID REFERENCES messages(id) ON DELETE SET NULL`
- `storage_bucket` `TEXT NOT NULL`
- `storage_path` `TEXT NOT NULL UNIQUE`
- `prompt` `TEXT NOT NULL`
- `revised_prompt` `TEXT`
- `provider` `TEXT NOT NULL`
- `model` `TEXT NOT NULL`
- `aspect_ratio` `TEXT`
- `style` `TEXT`
- `created_at` `TIMESTAMPTZ NOT NULL DEFAULT now()`

### 2.10 `tool_runs` & `usage_events`
**`tool_runs` (Stage 10):**
- `id`, `user_id`, `message_id`, `tool_name`, `arguments_json` (sanitized), `status` (`'awaiting_confirmation' | 'running' | 'completed' | 'failed' | 'denied'`), `result_summary`, `duration_ms`, `created_at`.

**`usage_events` (Quotas & Cost Tracking):**
- `id`, `user_id`, `event_type` (`'chat' | 'embedding' | 'image_gen' | 'voice_min' | 'video_proc'`), `provider`, `model`, `input_units`, `output_units`, `estimated_cost_usd`, `created_at`.

---

## 3. Ownership & Row-Level Security (RLS) Strategy

Defense-in-depth: **both** FastAPI queries **and** PostgreSQL RLS enforce isolation.

1. **Application Layer:** Every repository query explicitly includes `WHERE user_id = :current_user_id`.
2. **Database Layer (RLS):**
   - Enable and force RLS on all user-owned tables:
     ```sql
     ALTER TABLE conversations ENABLE ROW LEVEL SECURITY;
     ALTER TABLE conversations FORCE ROW LEVEL SECURITY;
     CREATE POLICY "Users manage own conversations"
       ON conversations FOR ALL
       USING (auth.uid() = user_id)
       WITH CHECK (auth.uid() = user_id);
     ```
   - Backend connections that use a privileged service role for background workers **never** run arbitrary user queries without setting/filtering `user_id`, and user-facing API requests can pass the user's JWT claim (`SET LOCAL request.jwt.claims`) when connecting via Postgres role so RLS acts as an active second lock.

---

## 4. Deletion & Retention Policies

- **Delete Conversation:** Deletes `conversations` row -> cascades to `messages` and `message_attachments`. Attached files/generated assets remain in `attachments`/`generated_assets` unless explicitly deleted or orphaned by retention policy (or user chooses "Delete conversation and its files").
- **Delete Attachment / Document:** Deletes `documents` -> cascades `document_chunks` (vectors removed immediately); enqueues storage object deletion from private bucket.
- **Delete Account (`/me/delete`):** Deletes `auth.users` row -> cascades all PostgreSQL rows -> triggers background cleanup job to purge all objects under `users/{user_id}/` in private object storage.

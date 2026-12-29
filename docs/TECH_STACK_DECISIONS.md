# ZEUS AI — Technology Stack Decisions & Trade-offs

> **Status:** Stage 1 Approved Baseline (Updated with Confirmed Product Decisions)  
> **Source of Truth:** [ZEUS_AI_Master_Project_Overview.md](../ZEUS_AI_Master_Project_Overview.md)

---

## 1. Local Workspace & Environment Baseline

Observed in the workspace (`c:\Users\Umer Khan\OneDrive\Desktop\ZEUS AI`) during Stage 1 discovery:
- **Existing files:** Only `ZEUS_AI_Master_Project_Overview.md` (no application code, no `.git` repository initialized locally yet).
- **Local runtimes detected:**
  - **Node.js:** `v24.19.0`
  - **Python:** `3.14.6` *(Note: when pinning Python dependencies in Stage 3+, verify wheel availability for `Python 3.14` vs `3.12`/`3.13` for native packages such as `asyncpg`, `pydantic-core`, `pgvector`, or `pymupdf`/OCR bindings, or use Docker/pyenv for reproducible parity.)*
  - **Git:** `2.51.0.windows.1`
  - **Docker:** Not installed in the current `PATH` (recommended for Stage 3+ local Postgres/pgvector/Redis parity, or use hosted Supabase dev project initially).

---

## 2. Recommended Technology Stack

### 2.1 Frontend: Next.js (App Router) + React + TypeScript + Tailwind CSS
- **Decision:** Next.js (App Router) with React, TypeScript (strict mode), and Tailwind CSS.
- **UI Primitives & Styling:** Accessible headless primitives (e.g., Radix UI / shadcn-style local components) with custom design tokens for **Black / White / Electric Blue** dark & light themes.
- **Markdown & Code Rendering:** `react-markdown` + `remark-gfm` + `rehype-sanitize` (or equivalent strict sanitizer) + syntax highlighter (e.g., Shiki or Prism) so model output is never rendered as raw unsanitized HTML.
- **Streaming Transport:** `fetch` with `ReadableStream` consuming **Server-Sent Events (SSE)** from the FastAPI backend, with `AbortController` for Stop Generation.
- **State Management:** React Context / lightweight store (e.g., Zustand) for UI/chat session state + TanStack Query (or explicit typed fetch hooks) for server state.
- **Alternative Considered:** Vite + React SPA.
  - *Trade-off:* Next.js provides SSR/routing conventions, clean environment separation, image optimization, and easy Vercel/Node hosting, while keeping all sensitive AI orchestration in the Python FastAPI backend.

### 2.2 Backend API: Python + FastAPI + Pydantic v2
- **Decision:** FastAPI (async ASGI via Uvicorn/Gunicorn) with Pydantic v2 for strict request/response/tool schema validation.
- **Why FastAPI over Node/Next.js API routes:**
  - Python has first-class ecosystems for AI SDKs, RAG chunking/parsing (`pypdf`/`pymupdf`, `python-docx`, `pandas`), OCR, and async media/video pipelines (`ffmpeg` subprocesses).
  - Clean separation between presentation (Next.js) and AI orchestration/security boundaries (FastAPI).
- **Streaming:** `StreamingResponse` emitting standard `text/event-stream` (SSE) events (`token`, `citation`, `tool_call`, `done`, `error`).

### 2.3 Database & Vector Search: PostgreSQL + `pgvector` (Free Cloud Supabase Dev)
- **Decision:** PostgreSQL 16+ with the `pgvector` extension, starting on a **free cloud Supabase development project**, while keeping SQLAlchemy/Alembic migrations and Docker Compose configs compatible with local Postgres+`pgvector` development.
- **Why unified Postgres + `pgvector`:**
  - Single transactional source of truth for users, conversations, messages, attachments, memories, and document chunks/embeddings.
  - Supports **Row-Level Security (RLS)** and relational `JOIN`s between `document_chunks` and `documents` / `knowledge_spaces` so vector similarity queries never leak across users.
  - Supports hybrid search by combining `pgvector` (`HNSW` cosine distance index) with PostgreSQL `tsvector` full-text search (`GIN` index).
- **Alternative Considered:** Dedicated vector DB (Pinecone, Qdrant, Weaviate).
  - *Trade-off:* Dedicated vector DBs add another service, cost, and synchronization/ACL-drift risk. `pgvector` is sufficient up to millions of chunks and keeps ownership/RLS atomic. Can be abstracted behind a `VectorStore` interface later if scale demands.

### 2.4 Authentication: Supabase Auth (Confirmed)
- **Evaluation of Supabase Auth:**
  - **Pros:** Built-in public multi-user registration, email/password, OAuth (Google/GitHub), JWT issuance (`HS256`/`ES256` / JWKS), native integration with Postgres `auth.uid()` for RLS, and free tier for development.
  - **Cons / Lock-in Mitigation:** Ties user identity UUIDs to Supabase `auth.users`. Mitigated by keeping an application-level `profiles` table (with a `role` field supporting future `admin` capability) and verifying JWTs in FastAPI middleware via a clean `AuthDependency` interface.
- **Decision:** **Supabase Auth** for public multi-user registration and authentication, with **server-side JWT verification in FastAPI** on every protected route (never trusting frontend-supplied `user_id` or `role`).

### 2.5 Private Object Storage: Supabase Storage (S3-Compatible Private Buckets)
- **Decision:** Private buckets in Supabase Storage (or S3/Cloudflare R2 in production).
- **Access Pattern:**
  - Buckets are **private by default** (`public = false`).
  - Uploads go through signed upload URLs or authenticated FastAPI endpoints that validate MIME type, magic bytes, and size limits.
  - Downloads/previews use **short-lived signed URLs** (e.g., 60–300 seconds) generated only after server-side ownership verification.

### 2.6 Background Workers & Queue: Staged Introduction (Redis + ARQ in Stage 6/7)
- **Decision:** Defer Redis and dedicated worker infrastructure until **Stage 6/7** when asynchronous document embedding, OCR, and video processing justify it. During Stages 3–5 (MVP auth, chat, memory), keep infrastructure lean (FastAPI + Supabase Postgres only) without overengineering.
- **When Introduced (Stage 6/7+):** Use **Redis** (local Docker or free-tier Upstash) + **ARQ** (async Python worker) so heavy extraction/OCR/FFmpeg jobs never block FastAPI request workers or exhaust memory. Job state persists in PostgreSQL (`documents.status`, `attachments.processing_status`).

### 2.7 AI Providers (Multi-Provider Adapter Layer)
All AI capabilities sit behind abstract Python interfaces in `services/api/app/providers/` with configurable usage limits and no paid accounts required during initial development:
- **Chat / Multimodal LLM (`LLMProvider`):**
  - **Primary:** **Google Gemini** (free-tier API key during development) for text, vision, and multimodal reasoning.
  - **Optional Secondary:** **Groq** (free-tier API key) for ultra-fast open-weight model inference (e.g., Llama/Mixtral).
  - **Extensible:** OpenAI-compatible and local/open-source providers (e.g., Ollama, vLLM) via the same `LLMProvider` interface.
- **Embeddings (`EmbeddingProvider`):**
  - **Primary:** Gemini embedding model (free tier) or local open-source embedding model; **fixed vector dimensions** recorded per index/model in schema metadata.
- **Image Generation (`ImageGenProvider`, Stage 9):**
  - Dedicated image provider (e.g., Gemini/Imagen free tier where available, or open-source/HuggingFace inference), invoked only on explicit user request.
- **Voice / Real-Time Talking Assistant (`VoiceProvider`, Stage 8):**
  - **Chat Voice Input (Push-to-Talk):** Browser `MediaRecorder` -> FastAPI -> STT provider (e.g., Groq Whisper free tier) -> editable transcript.
  - **Dedicated Talking Assistant (Full-Duplex):** **WebRTC** or real-time WebSocket via ephemeral session token minted by FastAPI (e.g., Gemini Live API if supported on free tier, or modular STT+LLM+TTS streaming).
- **Web Search (`SearchProvider`, Stage 10):**
  - Free-tier search API (e.g., Tavily/Brave free quota) behind a typed `SearchTool`.

### 2.8 Observability, Testing & CI
- **Logging:** Structured JSON logging (`structlog` or standard `logging` JSON formatter) with request IDs and strict PII/secret redaction.
- **Testing:**
  - Frontend: Vitest + React Testing Library + Playwright (E2E).
  - Backend: `pytest` + `pytest-asyncio` + `httpx.AsyncClient` with mocked AI providers for deterministic CI.
- **CI:** GitHub Actions (linting, type-checking, unit/integration tests).

---

## 3. Free-Tier Constraints & Capabilities Requiring Verification

1. **Provider Data/Training Policies:** Verify Google Gemini free-tier vs. paid API data-retention/training terms and Groq's API data-retention terms before launching to public users. (Free tiers on some providers may log prompts for abuse/improvement unless configured or upgraded.)
2. **Free-Tier Quotas & Limits:**
   - **Supabase Free Tier:** 500 MB database, 1 GB file storage, 50,000 MAUs, and automatic project pausing after 7 days of inactivity.
   - **Gemini & Groq Free Tiers:** Subject to requests-per-minute (RPM) and tokens-per-minute (TPM) caps; ZEUS must make limits configurable and surface clear rate-limit messages.
   - **Voice & Image Generation (Stages 8–9):** Verify whether Gemini Live (real-time audio) and image generation models are available on the free tier in your region at implementation time.
3. **Configuration Separation:** Maintain distinct `development`, `test` (mocked providers, isolated DB/schema), and `production` settings via environment profiles (`APP_ENV=development|test|production`).

# ZEUS AI — Technology Stack Decisions & Trade-offs

> **Status:** Stage 1 Architecture Proposal (Pending Review)  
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

### 2.3 Database & Vector Search: PostgreSQL + `pgvector` (Supabase Postgres)
- **Decision:** PostgreSQL 16+ with the `pgvector` extension, hosted on **Supabase** (or self-hosted Postgres + pgvector in Docker for local dev).
- **Why unified Postgres + `pgvector`:**
  - Single transactional source of truth for users, conversations, messages, attachments, memories, and document chunks/embeddings.
  - Supports **Row-Level Security (RLS)** and relational `JOIN`s between `document_chunks` and `documents` / `knowledge_spaces` so vector similarity queries never leak across users.
  - Supports hybrid search by combining `pgvector` (`HNSW` cosine distance index) with PostgreSQL `tsvector` full-text search (`GIN` index).
- **Alternative Considered:** Dedicated vector DB (Pinecone, Qdrant, Weaviate).
  - *Trade-off:* Dedicated vector DBs add another service, cost, and synchronization/ACL-drift risk. `pgvector` is sufficient up to millions of chunks and keeps ownership/RLS atomic. Can be abstracted behind a `VectorStore` interface later if scale demands.

### 2.4 Authentication: Supabase Auth (Evaluated & Recommended)
- **Evaluation of Supabase Auth:**
  - **Pros:** Built-in email/password, OAuth (Google/GitHub), magic links, JWT issuance (`HS256`/`ES256` / JWKS), native integration with Postgres `auth.uid()` for RLS, and zero-cost free tier for initial development.
  - **Cons / Lock-in Mitigation:** Ties user identity UUIDs to Supabase `auth.users`. Mitigated by keeping an application-level `profiles` table and verifying JWTs in FastAPI middleware via a clean `AuthDependency` interface so another OIDC/JWT provider (Auth0, Clerk, Keycloak) could replace it without rewriting business logic.
- **Decision:** **Supabase Auth** for Stage 3+, with **server-side JWT verification in FastAPI** on every protected route (never trusting frontend-supplied `user_id`).

### 2.5 Private Object Storage: Supabase Storage (S3-Compatible Private Buckets)
- **Decision:** Private buckets in Supabase Storage (or S3/Cloudflare R2 in production).
- **Access Pattern:**
  - Buckets are **private by default** (`public = false`).
  - Uploads go through signed upload URLs or authenticated FastAPI endpoints that validate MIME type, magic bytes, and size limits.
  - Downloads/previews use **short-lived signed URLs** (e.g., 60–300 seconds) generated only after server-side ownership verification.

### 2.6 Background Workers & Queue: Redis + ARQ / Celery (or Dramatiq)
- **Decision:** **Redis + ARQ** (async Python worker built on `asyncio` and Pydantic) for Stage 6/7+, or **Celery** if heavier task routing/retries are needed.
- **Why async workers are mandatory:**
  - Document extraction, OCR, embedding generation, and especially **video frame/audio extraction** must never block FastAPI request workers or exhaust server memory.
  - Jobs persist status in PostgreSQL (`documents.status`, `attachments.processing_status`) so the UI can poll or subscribe to progress updates.

### 2.7 AI Providers (Provider-Independent Adapter Layer)
All AI capabilities sit behind abstract Python interfaces in `services/api/app/providers/`:
- **Chat / Multimodal LLM (`LLMProvider`):**
  - Primary candidate: **Google Gemini** (`google-genai` SDK) for strong multimodal (text, image, PDF, video/audio) support and competitive pricing.
  - Secondary / fallback candidates: **OpenAI** or **OpenAI-compatible** endpoints (e.g., Groq, OpenRouter, local Ollama/vLLM) behind the same `LLMProvider` interface.
- **Embeddings (`EmbeddingProvider`):**
  - Dedicated embedding model (e.g., Gemini `text-embedding-004` / OpenAI `text-embedding-3-small`), with **fixed vector dimensions** recorded per index/model in schema metadata so model changes trigger controlled re-indexing.
- **Image Generation (`ImageGenProvider`):**
  - Dedicated image provider (e.g., Imagen / Gemini image generation or OpenAI `gpt-image-1` / Replicate/Flux), invoked only via explicit image-generation intent or tool/mode.
- **Voice / Real-Time Talking Assistant (`VoiceProvider`):**
  - **Chat Voice Input (Push-to-Talk):** Browser `MediaRecorder` -> FastAPI -> STT provider (e.g., Whisper / Deepgram / Groq Whisper) -> editable transcript in composer.
  - **Dedicated Talking Assistant (Full-Duplex):** **WebRTC** (via ephemeral session token minted by FastAPI, e.g., OpenAI Realtime API or Gemini Multimodal Live API over WebRTC/WebSocket) so audio streams directly with low latency, VAD, and barge-in interruption.
- **Web Search (`SearchProvider`, Stage 10):**
  - Tavily, Brave Search, or Serper API behind a typed `SearchTool`.

### 2.8 Observability, Testing & CI
- **Logging:** Structured JSON logging (`structlog` or standard `logging` JSON formatter) with request IDs and strict PII/secret redaction.
- **Testing:**
  - Frontend: Vitest + React Testing Library + Playwright (E2E).
  - Backend: `pytest` + `pytest-asyncio` + `httpx.AsyncClient` with mocked AI providers for deterministic CI.
- **CI:** GitHub Actions (linting, type-checking, unit/integration tests).

---

## 3. Summary of Key Trade-offs Requiring Confirmation

1. **Free-tier vs. Paid APIs:** Supabase free tier + Gemini free/pay-as-you-go tier + Redis (Upstash free tier or local Docker) allows near-zero-cost Stage 1–6 development, whereas real-time WebRTC voice, high-volume image generation, and video processing incur per-minute/per-asset API costs.
2. **Local Docker vs. Cloud Dev Services:** Docker is not currently installed on this Windows machine. We can either install Docker Desktop for local Postgres+pgvector+Redis, or use a free-tier Supabase dev project + local SQLite/mocked Redis only where appropriate (though Postgres+pgvector is strongly preferred from Stage 3 onward to avoid SQLite/Postgres dialect drift).

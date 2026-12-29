# ZEUS AI — System Architecture

> **Status:** Stage 1 Approved Baseline (Updated with Confirmed Product Decisions)  
> **Source of Truth:** [ZEUS_AI_Master_Project_Overview.md](../ZEUS_AI_Master_Project_Overview.md)

---

## 1. Architectural Overview

ZEUS AI follows a **modular, service-oriented monorepo architecture** with strict separation between:
1. **Presentation Layer (`apps/web`):** Next.js + React + TypeScript web application.
2. **API & Security Gateway (`services/api`):** FastAPI server handling authentication, authorization, rate limiting, validation, and SSE streaming.
3. **AI Orchestration & Domain Services:** Chat service, Context/Memory assembler, RAG retrieval service, Media/Upload service, Voice session broker, Image generation service, and Tool execution engine.
4. **Provider Adapter Layer:** Interchangeable adapters for LLMs, embeddings, STT/TTS/realtime voice, image generation, and web search.
5. **Asynchronous Worker Layer (`services/api/app/workers`, Stage 6/7+):** Background workers introduced when justified by document ingestion, OCR, and video processing; Stages 3–5 run lean on FastAPI + Supabase Postgres without Redis overhead.
6. **Data & Storage Layer:** Free cloud Supabase PostgreSQL + `pgvector` + Supabase Auth + Private Supabase Storage (with Docker/local dev compatibility), plus isolated `development`, `test`, and `production` configuration profiles.

---

## 2. High-Level System Diagram

```mermaid
flowchart TB
    User["User Browser (Desktop / Tablet / Mobile)"]

    subgraph Frontend["apps/web (Next.js + React + TS)"]
        UI["Chat, Sidebar, Voice Mode, File Composer"]
        AuthClient["Supabase Auth Client (JWT)"]
        WebRTC["WebRTC / MediaRecorder Client"]
    end

    subgraph Backend["services/api (FastAPI)"]
        Gateway["Auth Middleware + Rate Limiter + Pydantic Validation"]
        ChatSvc["Chat & Streaming Service (SSE)"]
        RAGSvc["RAG Retrieval & Citation Service"]
        MemSvc["Context & Memory Service"]
        MediaSvc["Upload Validation & Signed URL Service"]
        VoiceBroker["Voice Ephemeral Token & Transcript Broker"]
        ImgSvc["Image Generation Service"]
        ToolSvc["Typed Tool Registry & Sandbox Runner"]
    end

    subgraph Workers["Async Background Workers (ARQ + Redis)"]
        DocWorker["Document Parser + Chunker + Embedder"]
        OCRWorker["OCR Worker"]
        VideoWorker["Video FFmpeg Frame/Audio Extractor"]
    end

    subgraph Providers["External AI Providers (Behind Adapters)"]
        LLM["LLM Adapter (Gemini Primary / Groq / Local / Compatible)"]
        Embed["Embedding Adapter (Gemini / Local)"]
        RT["Realtime Voice / STT / TTS Adapter"]
        ImgGen["Image Gen Adapter"]
        Search["Web Search Adapter"]
    end

    subgraph Data["Data & Private Storage"]
        PG[("PostgreSQL + pgvector (RLS Enabled)")]
        Obj[("Private Object Storage (Signed URLs)")]
        Redis[("Redis (Queue / Rate Limit / Cache)")]
    end

    User --> UI
    UI -->|"HTTPS + Bearer JWT + SSE"| Gateway
    WebRTC <-->|"Low-Latency Audio (Ephemeral Token)"| RT
    Gateway --> ChatSvc & RAGSvc & MemSvc & MediaSvc & VoiceBroker & ImgSvc & ToolSvc
    ChatSvc --> LLM
    RAGSvc --> Embed
    RAGSvc --> PG
    MemSvc --> PG
    VoiceBroker --> RT
    ImgSvc --> ImgGen
    ImgSvc --> Obj
    ToolSvc --> Search
    MediaSvc --> Obj
    MediaSvc --> Redis
    Redis --> Workers
    Workers --> Obj
    Workers --> Embed
    Workers --> LLM
    Workers --> PG
```

---

## 3. Core Service Responsibilities

| Component | Responsibilities | Explicitly Does NOT Do |
|---|---|---|
| **Frontend (`apps/web`)** | Renders responsive chat UI, markdown/code, file previews, voice UI, theme/settings; holds user session JWT. | Never holds AI provider keys, service-role keys, or executes authorization logic as truth. |
| **API Gateway (`FastAPI`)** | Verifies JWT on every private route, enforces rate limits/quotas, validates Pydantic schemas, logs audit events. | Never runs heavy synchronous video/OCR parsing inside HTTP request handlers. |
| **Chat Service** | Builds prompt context (system prompt + approved memories + RAG chunks + recent turns), streams tokens via SSE, persists messages, supports cancel/regenerate. | Never hardcodes a single LLM vendor SDK inside route handlers. |
| **RAG Service** | Embeds queries, runs user-scoped `pgvector` + keyword hybrid retrieval, wraps retrieved chunks as untrusted data with citations. | Never queries chunks without `user_id` (and optional `knowledge_space_id`) filters. |
| **Media & Upload Service** | Validates MIME + magic bytes + size quotas, stores originals in private bucket, enqueues ingestion jobs, issues short-lived signed URLs. | Never exposes public bucket URLs or executes uploaded files. |
| **Background Workers** | Extracts text (PDF/DOCX/CSV/TXT), runs OCR, chunks & embeds, extracts video audio/keyframes via FFmpeg, updates job status in DB. | Never loads entire large videos into RAM; cleans up temp files after job completion. |
| **Voice Broker** | Mints short-lived ephemeral tokens for WebRTC talking-assistant sessions, handles STT transcription endpoints, persists transcripts per user policy. | Never proxies full-duplex real-time audio through standard REST endpoints. |
| **Tool Engine** | Validates tool arguments against JSON/Pydantic schemas, checks user confirmation for side-effect tools, enforces timeouts/budgets. | Never executes arbitrary user code in the main FastAPI process. |

---

## 4. Key Runtime Flows

### 4.1 Streaming Text Chat + Memory + RAG
1. User sends message via `POST /api/v1/conversations/{id}/messages` (with optional `attachment_ids` or `knowledge_space_id`).
2. FastAPI verifies JWT, checks conversation ownership, persists user message.
3. Context Assembler fetches:
   - Recent conversation turns (within token budget; older turns summarized if needed).
   - User-approved active memories (if enabled).
   - Top-K RAG chunks from `document_chunks` filtered by `user_id` (and `knowledge_space_id` / `attachment_ids`).
4. Prompt builder isolates untrusted document/tool content in clearly delimited data blocks with anti-injection instructions.
5. `LLMProvider.stream_chat()` streams tokens -> FastAPI emits SSE events (`delta`, `citation`, `done`) -> client renders incrementally.
6. On completion (or client abort/stop), assistant message and citations are persisted to `messages`.

### 4.2 Asynchronous Video & Multimodal File Processing
1. Client requests upload or uploads file to `POST /api/v1/files/upload` (or signed upload URL).
2. Backend validates extension, magic bytes, and user quota; stores object in private storage (`users/{user_id}/uploads/{file_id}`); creates `attachments` row with `status = 'queued'`.
3. ARQ worker picks up job:
   - **Documents (PDF/DOCX/TXT/CSV):** Extracts text + page/section metadata -> normalizes -> chunks -> embeds -> inserts into `document_chunks` -> marks `ready`.
   - **Images (JPG/PNG/WEBP):** Validates dimensions, runs OCR if needed, generates thumbnail/metadata; vision model analyzes image directly at chat time or via cached description.
   - **Videos (MP4/MOV):** Streams to isolated temp workspace -> validates duration/codec via `ffprobe` -> extracts audio track for STT transcript + samples keyframes at controlled intervals -> stores transcript & frame summaries -> cleans temp disk -> marks `ready`.
4. UI displays live `queued -> processing -> ready | failed` status.

### 4.3 Dedicated Talking Assistant (Real-Time Voice)
1. User clicks **Voice Mode** and grants browser microphone permission.
2. Frontend calls `POST /api/v1/voice/session` -> FastAPI checks quota and requests a short-lived **ephemeral session token** from the configured Realtime Voice Provider.
3. Browser establishes direct **WebRTC** (or provider-supported real-time WebSocket) audio stream using the ephemeral token.
4. UI tracks `listening` -> `thinking` -> `speaking` states, supports **barge-in interruption** and **mute/exit**.
5. On turn completion or session end, transcripts are optionally persisted to the active conversation via `POST /api/v1/voice/session/{id}/transcript` according to user privacy settings.

---

## 5. Proposed Monorepo Repository Structure

Follows Section 7 of the master overview, creating folders **only as each stage begins** (no empty placeholder directories):

```text
zeus-ai/
├── apps/
│   └── web/                        # Stage 2+: Next.js + React + TypeScript + Tailwind
│       ├── src/
│       │   ├── app/                # App Router pages & layouts
│       │   ├── components/         # Reusable UI primitives & theme tokens
│       │   ├── features/           # chat/, voice/, files/, settings/, memory/
│       │   ├── hooks/              # useChatStream, useVoiceSession, useAttachments
│       │   └── lib/                # API client, auth client, markdown sanitizer
│       └── tests/                  # Vitest + Playwright
├── services/
│   └── api/                        # Stage 3+: FastAPI + Pydantic + ARQ workers
│       ├── app/
│       │   ├── api/v1/             # Route handlers (auth, chat, files, rag, voice, images, tools)
│       │   ├── core/               # Config, security/JWT, logging, rate-limit, errors
│       │   ├── db/                 # SQLAlchemy/asyncpg session, Alembic migrations
│       │   ├── models/             # ORM / DB models
│       │   ├── schemas/            # Pydantic v2 request/response/SSE schemas
│       │   ├── services/           # Business logic (chat, context, memory, media)
│       │   ├── providers/          # Adapter interfaces + Gemini/OpenAI/etc. implementations
│       │   ├── rag/                # Extractors, chunkers, embedders, retriever
│       │   ├── voice/              # Ephemeral session & STT/TTS helpers
│       │   ├── tools/              # Typed tool registry & sandboxed executors
│       │   └── workers/            # ARQ background job definitions
│       └── tests/                  # pytest unit, integration & security isolation tests
├── packages/
│   └── shared/                     # Optional shared OpenAPI/JSON schemas or TS types
├── infra/                          # Docker Compose (Postgres+pgvector, Redis), deployment configs
├── docs/                           # Stage 1+ architecture, DB, API, security, roadmap docs
├── scripts/                        # Dev setup, DB seed, OpenAPI export scripts
├── .env.example                    # Documented environment variable template (no secrets)
├── .gitignore
└── README.md
```

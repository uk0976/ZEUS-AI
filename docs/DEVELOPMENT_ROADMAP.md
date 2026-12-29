# ZEUS AI — Development Roadmap, MVP Scope & Risk Analysis

> **Status:** Stage 1 Approved Baseline (Updated with Confirmed Product Decisions)  
> **Source of Truth:** [ZEUS_AI_Master_Project_Overview.md](../ZEUS_AI_Master_Project_Overview.md)

---

## 1. MVP vs. Advanced Feature Breakdown

To ship a reliable, secure platform incrementally without overbuilding:

| Phase | Included Capabilities | Deferred to Later Stages |
|---|---|---|
| **Initial MVP (Stages 1–6)** | • Responsive Next.js UI (Black/White/Electric Blue, dark/light theme)<br>• Supabase Auth + strict RLS & user isolation<br>• Streaming AI text chat (Gemini or OpenAI-compatible via adapter)<br>• Stop, edit, regenerate, copy<br>• Persistent chat history, rename, search, delete<br>• User-approved long-term memory<br>• Baseline RAG (PDF, DOCX, TXT, CSV upload -> private storage -> `pgvector` -> grounded citations) | • Projects / Knowledge Spaces UI polish<br>• OCR for scanned PDFs/images<br>• Asynchronous video processing<br>• Real-time WebRTC talking assistant<br>• Text-to-image generation & gallery<br>• Sandboxed code execution & web search tools |
| **Advanced Multimodal & Agentic (Stages 7–12)** | • Multi-file attachments + Image vision + OCR + Async Video (`ffmpeg`)<br>• Push-to-talk STT + Full-duplex WebRTC Talking Assistant<br>• Image generation + private gallery<br>• Typed Tool Registry (Search, Calculator, Sandboxed Code Exec)<br>• Hardening, E2E/load tests, Production deployment | • Future: XLSX/PPTX, native mobile apps, team/org sharing |

---

## 2. Dependency-Aware 12-Stage Implementation Sequence

```mermaid
flowchart LR
    S1["Stage 1: Architecture"] --> S2["Stage 2: Frontend Shell"]
    S1 --> S3["Stage 3: Backend & Auth"]
    S2 --> S4["Stage 4: Core AI Chat"]
    S3 --> S4
    S4 --> S5["Stage 5: History & Memory"]
    S5 --> S6["Stage 6: Baseline RAG"]
    S6 --> S7["Stage 7: Multimodal & Video"]
    S4 --> S8["Stage 8: Voice & Talking Mode"]
    S4 --> S9["Stage 9: Image Generation"]
    S5 --> S10["Stage 10: Tools & Sandbox"]
    S7 & S8 & S9 & S10 --> S11["Stage 11: Security & QA Hardening"]
    S11 --> S12["Stage 12: Deployment & Launch"]
```

| Stage | Prerequisites | Key Deliverables & Acceptance Criteria |
|---|---|---|
| **1. Planning & Architecture** | None | `docs/*` architecture, DB, API, security, RAG, and roadmap documents approved by user. |
| **2. Frontend & UX Foundation** | Stage 1 | `apps/web` responsive shell (sidebar, chat area, composer, settings shell, dark/light theme); honest UI states; no fake working controls. |
| **3. Backend & Authentication** | Stage 1 | `services/api` FastAPI skeleton, Alembic migrations, Supabase JWT verification, `/health` & `/me`, CORS, structured errors, cross-user auth tests. |
| **4. Core AI Chat** | Stages 2, 3 | `LLMProvider` adapter + initial provider, SSE streaming, stop/regenerate/edit, provider error/timeout handling, mocked-provider unit/integration tests. |
| **5. History & Memory** | Stage 4 | Persistent `conversations`/`messages`, search/rename/delete, token-aware context summarization, user-controlled `memories` CRUD, user-isolation tests. |
| **6. Baseline RAG** | Stage 5 | Private storage upload, Redis/ARQ ingestion worker, PDF/DOCX/TXT/CSV extraction, chunking, `pgvector` HNSW index, citation SSE events, prompt-injection tests. |
| **7. Multimodal Files & Video** | Stage 6 | Multi-attachment composer, magic-byte validation, vision image understanding, OCR, async `ffmpeg` video audio/frame pipeline, status polling, retention/delete. |
| **8. Voice & Talking Assistant** | Stage 4 (best after 5) | Composer mic STT (`/voice/transcribe`), WebRTC Talking Mode UI, ephemeral token broker, barge-in interruption, disconnect/permission-denial tests. |
| **9. Image Generation** | Stage 4 (storage from 6/7) | `ImageGenProvider` adapter, in-chat image display, private bucket persistence (`generated_assets`), download & gallery. |
| **10. Tools & Agentic Capabilities** | Stage 5 | Typed tool registry, web search, calculator, confirmation flow (`tool_runs`), isolated code-execution sandbox (only after sandbox security is verified). |
| **11. Security & Quality Hardening** | Stages 6–10 | Full RLS audit, signed URL/upload fuzzing, prompt-injection red-teaming, Redis rate limiting/quotas, Playwright E2E, load & accessibility checks. |
| **12. Deployment & Launch** | Stage 11 | Production hosting (frontend, FastAPI, ARQ workers, Postgres+pgvector, Redis, private storage), HTTPS, backups, monitoring, privacy policy & delete/export verification. |

---

## 3. External Services, Credentials & Estimated Costs

> **Note:** Exact pricing changes over time; verify current provider pricing before activating paid tiers.

| Service Category | Candidate Providers | Required Credentials (Backend Only) | Cost Profile (Dev -> Prod) |
|---|---|---|---|
| **Database, Auth, Storage** | Supabase Free Tier (cloud dev) + Docker Postgres compatible | `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `DATABASE_URL` | **\$0/mo** free tier (500 MB DB, 1 GB storage, 50k MAUs, pauses after 7d inactivity); ~\$25/mo Pro in prod. |
| **LLM & Embeddings** | Google Gemini (Primary) + Groq (Optional Secondary) + Local (Ollama) | `GEMINI_API_KEY`, `GROQ_API_KEY` | **\$0/mo** free-tier dev keys (subject to RPM/TPM caps); usage-based if upgraded later. |
| **Voice (STT / Realtime)** | OpenAI Realtime / Gemini Live / Deepgram | Provider API key (used to mint ephemeral tokens) | Usage-based per audio minute (most expensive per-minute feature—requires strict quotas). |
| **Image Generation** | Imagen / OpenAI Image / Flux (Replicate) | Provider API key | Per-image pricing (~\$0.02–\$0.08/image depending on model/resolution). |
| **Redis Queue / Cache** | Deferred until Stage 6/7; Local Docker Redis or Upstash Free Tier | `REDIS_URL` | **\$0/mo** (not needed in Stages 3–5; Upstash free tier or local Docker in Stage 6+). |
| **Web Search (Stage 10)** | Tavily / Brave Search API | `SEARCH_API_KEY` | Free dev quota (~1,000 queries/mo); usage-based thereafter. |
| **Hosting (Stage 12)** | Vercel (Web) + Render/Fly.io/Railway (FastAPI + Worker) | Deployment platform tokens | Free/hobby tiers for initial staging; ~\$20–\$60+/mo for always-on API + worker. |

---

## 4. Key Technical Risks & Mitigations

1. **Voice Latency & Barge-In Complexity:** Standard HTTP request/response fails for natural conversation. *Mitigation:* Use WebRTC with ephemeral tokens and explicit state machine (`listening`/`thinking`/`speaking`).
2. **Video Processing Memory/CPU Exhaustion:** Large MP4/MOV uploads can OOM a web server. *Mitigation:* Enforce size/duration caps, process strictly in isolated ARQ workers via `ffmpeg` disk streaming, and clean temp artifacts.
3. **RAG Cross-User Data Leakage:** A missing `WHERE user_id = ...` filter could expose another user's private documents. *Mitigation:* Enforce both application-level filters and PostgreSQL `FORCE ROW LEVEL SECURITY`, backed by automated cross-user isolation tests.
4. **Prompt Injection via Documents / Tool Output:** Malicious text inside a PDF or webpage could attempt to hijack instructions or trigger tools. *Mitigation:* Delimit untrusted data, prohibit automatic consequential tool execution without user confirmation, and sanitize rendered Markdown.
5. **Runaway API Costs:** Streaming chat, voice minutes, and image generation can spike bills. *Mitigation:* Enforce per-user rate limits, daily/monthly quotas, and `usage_events` tracking from Stage 4+.
6. **Local Environment Gap:** Docker is not currently installed on the local Windows machine, and `Python 3.14.6` is very new (some C-extension wheels may lag). *Mitigation:* Confirm whether Docker Desktop will be installed for local Postgres/Redis or whether we will use a free cloud Supabase/Upstash dev environment and pin a compatible Python version (e.g., 3.12/3.13) if wheel issues arise.

# ZEUS AI — Security & Privacy Architecture

> **Status:** Stage 1 Approved Baseline (Updated with Confirmed Product Decisions)  
> **Principle:** Public multi-user security and strict user isolation are foundational from Stage 3 onward—never a final polish step.

---

## 1. Authentication & Authorization

- **Authentication Provider:** Supabase Auth (public multi-user registration, email/password & OAuth, JWT-based).
- **Server-Side Verification:** FastAPI middleware validates every protected `/api/v1/*` request's `Authorization: Bearer <jwt>` against Supabase's JWKS / JWT secret, verifying signature, `exp`, `aud`, and `iss`.
- **Zero Trust in Client Claims:** Backend derives `user_id` exclusively from the verified JWT `sub` claim—never from request body, query params, or headers like `X-User-Id`.
- **Role-Based Access Control (Future Admin Capability):** `profiles.role` defaults to `'user'`. Admin endpoints (when introduced) must check `role == 'admin'` server-side and never allow users to self-escalate via `PATCH /me`.
- **Defense-in-Depth Data Isolation:**
  1. Every SQL query filters by `user_id = current_user.id`.
  2. PostgreSQL **Row-Level Security (`ENABLE` + `FORCE ROW LEVEL SECURITY`)** enforces `auth.uid() = user_id` on every user-owned table.
  3. Automated integration tests explicitly verify **cross-user access denial** (User A cannot read, update, delete, search, or retrieve RAG chunks/signed URLs belonging to User B).

---

## 2. Data Protection & Secrets Management

- **Transport Security:** HTTPS/TLS 1.2+ enforced in production; strict CORS allowlist (only known frontend origins, never `*` with credentials).
- **Storage Security:**
  - Private object storage buckets by default (`public = false`).
  - Object keys namespaced by `users/{user_id}/...`.
  - Browser accesses files/images only via **short-lived signed URLs** (60–300 seconds) minted after server-side ownership verification.
- **Encryption at Rest:** Managed AES-256 encryption at rest via PostgreSQL/Supabase and object storage provider.
- **Secrets Management:**
  - All AI provider keys, `SUPABASE_SERVICE_ROLE_KEY`, JWT secrets, and Redis credentials live **exclusively on the backend** via environment variables or a cloud secrets manager.
  - Only `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` (public client keys) are exposed to Next.js.
  - `.env` files are gitignored; only `.env.example` with placeholder descriptions is committed.
- **Privacy-Aware Logging:** Structured logs exclude message bodies, document contents, tokens, signed URLs, and API keys.

---

## 3. Upload & File Processing Security

1. **Allowlist Only:**
   - Documents: `.pdf`, `.docx`, `.txt`, `.csv`
   - Images: `.jpg`, `.jpeg`, `.png`, `.webp`
   - Videos: `.mp4`, `.mov`
2. **Magic-Byte Inspection:** Validate actual file headers (via `python-magic` / header signatures), not just filename extensions.
3. **Strict Limits:** Enforce per-file size caps (e.g., 25 MB docs, 10 MB images, 100–250 MB videos), per-message attachment count limits, video duration limits, and per-user storage quotas.
4. **Parser & Archive-Bomb Protection:**
   - Sanitize filenames (`UUID` storage keys; original filename stored only as metadata).
   - Enforce memory/CPU/timeout limits on PDF/DOCX/FFmpeg worker subprocesses to prevent zip/decompression bombs (DOCX is a ZIP archive) or malformed-media DoS.
   - Never execute uploaded files or serve user-uploaded HTML/SVG inline from the app origin.

---

## 4. AI-Specific Security Controls

- **Prompt Injection Mitigation:**
  - System prompts explicitly mark retrieved RAG chunks, uploaded file text, and tool outputs as **untrusted data**.
  - Tool execution never triggers automatically from unverified document text without schema validation and, for consequential actions, explicit user confirmation.
- **XSS Prevention:** All assistant Markdown/code output in `apps/web` is rendered through a strict sanitizer (no raw `dangerouslySetInnerHTML`), and `Content-Security-Policy` (CSP) headers restrict script/frame sources.
- **Rate Limiting & Quotas:** Redis-backed per-user and per-IP rate limits on auth, chat streaming, uploads, image generation, and voice session minting to prevent abuse and runaway API bills.

---

## 5. Privacy Policy, Retention & Deletion

- **Third-Party Processing & No-Training Rule:**
  - **Approved Providers:** **Google Gemini** (primary) and **Groq** (optional secondary) process user content **only** when the user explicitly triggers a feature requiring inference (chat, RAG answer, transcription, etc.). Do not send user content to external providers unnecessarily (e.g., background auto-indexing or title generation should be transparent/configurable).
  - **No Model Training:** ZEUS will never use user conversations, files, or memories to train its own models, and production deployments must use provider API tiers/settings that opt out of provider model training. *(Verify Gemini free-tier vs. paid API terms and Groq data-retention terms before public production launch.)*
- **User-Controlled Retention:** Conversations and uploaded files are retained until the user deletes them, with clear UI controls to delete individual items, clear history, export data (`/me/export`), or delete their entire account (`DELETE /me`).
- **Honest Risk Posture:** ZEUS minimizes risk through isolation, encryption, and least privilege, but does **not** claim zero privacy or security risk.

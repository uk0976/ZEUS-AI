# ZEUS AI — API Design & Service Contracts

> **Status:** Stage 1 Architecture Proposal (Pending Review)  
> **Base Path:** `/api/v1`  
> **Transport:** HTTPS JSON + Server-Sent Events (SSE) for streaming + WebRTC/WebSocket for real-time voice

---

## 1. API Conventions

- **Authentication:** Every private route requires `Authorization: Bearer <supabase_jwt>`. FastAPI validates signature, expiration, issuer, and extracts `user_id`.
- **Standard Error Format:**
  ```json
  {
    "error": {
      "code": "RATE_LIMIT_EXCEEDED",
      "message": "Too many requests. Please wait before retrying.",
      "request_id": "req_01J...",
      "details": {}
    }
  }
  ```
- **Pagination:** Cursor-based (`?cursor=...&limit=30`) for conversations and messages; offset/limit for search results.
- **Idempotency & Abort:** Streaming endpoints support client disconnect / `AbortController` cancellation and clean partial-message persistence.

---

## 2. Endpoint Catalog by Domain

### 2.1 Health & User Profile (Stage 3+)
| Method | Endpoint | Purpose |
|---|---|---|
| `GET` | `/api/v1/health` | Liveness + DB/Redis readiness check (no secrets exposed). |
| `GET` | `/api/v1/me` | Fetch authenticated user's profile, preferences, and quota usage. |
| `PATCH` | `/api/v1/me` | Update theme, preferred model/provider, voice settings, memory toggle. |
| `POST` | `/api/v1/me/export` | Export user conversations, memories, and metadata as JSON archive. |
| `DELETE` | `/api/v1/me` | Delete account, cascade DB data, and purge private storage objects. |

### 2.2 Conversations & Streaming Chat (Stage 4–5)
| Method | Endpoint | Purpose |
|---|---|---|
| `GET` | `/api/v1/conversations` | List user's conversations (paginated, optional `knowledge_space_id` or `q` search). |
| `POST` | `/api/v1/conversations` | Create a new conversation. |
| `GET` | `/api/v1/conversations/{id}` | Fetch conversation metadata + paginated message history. |
| `PATCH` | `/api/v1/conversations/{id}` | Rename or archive conversation. |
| `DELETE` | `/api/v1/conversations/{id}` | Delete conversation (with optional `?delete_files=true`). |
| `POST` | `/api/v1/conversations/{id}/messages` | Send user message (with optional `attachment_ids`, `model`, `use_rag`) and **stream SSE response**. |
| `POST` | `/api/v1/conversations/{id}/messages/{msg_id}/regenerate` | Regenerate assistant response for a prior user turn (SSE). |
| `PATCH` | `/api/v1/conversations/{id}/messages/{msg_id}` | Edit a user message and stream a new response branch (SSE). |
| `POST` | `/api/v1/conversations/{id}/stop` | Signal server-side cancellation for an active generation stream. |

**SSE Event Contract (`POST .../messages`):**
```text
event: message_start
data: {"message_id": "uuid", "conversation_id": "uuid", "model": "gemini-2.5-flash"}

event: delta
data: {"text": "Here is "}

event: citation
data: {"document_id": "uuid", "file_name": "report.pdf", "page": 4, "chunk_id": "uuid"}

event: tool_call
data: {"tool_run_id": "uuid", "tool_name": "web_search", "status": "running"}

event: done
data: {"message_id": "uuid", "status": "completed", "token_usage": {"input": 420, "output": 180}}

event: error
data: {"code": "PROVIDER_TIMEOUT", "message": "The AI provider timed out. Please retry."}
```

### 2.3 Long-Term Memory (Stage 5)
| Method | Endpoint | Purpose |
|---|---|---|
| `GET` | `/api/v1/memories` | List user's saved memories. |
| `POST` | `/api/v1/memories` | Explicitly create a memory item. |
| `PATCH` | `/api/v1/memories/{id}` | Edit memory text or toggle `is_active`. |
| `DELETE` | `/api/v1/memories/{id}` | Permanently delete a memory item. |

### 2.4 Files, Multimodal Uploads & RAG (Stage 6–7)
| Method | Endpoint | Purpose |
|---|---|---|
| `POST` | `/api/v1/files/upload` | Multipart upload (or presigned upload initiation) with MIME/magic-byte/quota validation; enqueues async processing. |
| `GET` | `/api/v1/files/{id}/status` | Poll ingestion/video processing status (`queued`, `processing`, `ready`, `failed`). |
| `GET` | `/api/v1/files/{id}/signed-url` | Issue short-lived (e.g., 120s) signed URL for authorized preview/download. |
| `DELETE` | `/api/v1/files/{id}` | Delete file from private storage, `attachments`, `documents`, and `document_chunks`. |
| `GET` | `/api/v1/knowledge-spaces` | List/create/manage knowledge spaces (Stage 6+). |
| `POST` | `/api/v1/documents/{id}/reindex` | Re-run chunking and embedding for an owned document. |

### 2.5 Voice & Talking Assistant (Stage 8)
| Method | Endpoint | Purpose |
|---|---|---|
| `POST` | `/api/v1/voice/transcribe` | Upload short audio clip from chat composer mic -> returns editable STT transcript. |
| `POST` | `/api/v1/voice/session` | Mint short-lived ephemeral WebRTC/Realtime session token + session ID. |
| `POST` | `/api/v1/voice/session/{id}/transcript` | Persist voice conversation turns to a conversation (if user enabled transcript saving). |

### 2.6 Image Generation (Stage 9)
| Method | Endpoint | Purpose |
|---|---|---|
| `POST` | `/api/v1/images/generate` | Generate image(s) from prompt, optional `aspect_ratio`/`style`, store in private bucket, link to conversation. |
| `GET` | `/api/v1/images` | List user's generated images (gallery) with short-lived signed URLs. |
| `DELETE` | `/api/v1/images/{id}` | Delete generated image asset. |

### 2.7 Tools & Confirmations (Stage 10)
| Method | Endpoint | Purpose |
|---|---|---|
| `GET` | `/api/v1/tools` | List available tools and their enabled/permission state. |
| `POST` | `/api/v1/tools/runs/{id}/confirm` | Approve or deny a pending consequential tool execution (`{"approved": true}`). |

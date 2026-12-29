# ZEUS AI — Frontend Architecture (Stage 2)

> **Status:** Implemented (Stage 2 Foundation)  
> **App Root:** `apps/web/` (Next.js App Router + React + TypeScript + Tailwind CSS v4)

---

## 1. Directory Structure

```text
apps/web/
├── src/
│   ├── app/
│   │   ├── layout.tsx                  # Root layout, fonts (Inter, JetBrains Mono), ThemeProvider
│   │   ├── globals.css                 # Dark/Light CSS custom properties & Tailwind v4 setup
│   │   ├── page.tsx                    # Main chat workspace (/)
│   │   ├── login/page.tsx              # Sign-in page (Supabase Auth ready)
│   │   ├── register/page.tsx           # Registration page (Supabase Auth ready)
│   │   ├── forgot-password/page.tsx    # Password reset request page
│   │   ├── settings/page.tsx           # Tabbed settings (General, Appearance, Models, Memory, Privacy, Data)
│   │   ├── profile/page.tsx            # User profile & account isolation overview
│   │   ├── knowledge-spaces/page.tsx   # RAG Knowledge Spaces UI shell
│   │   ├── image-generation/page.tsx   # Text-to-image studio & gallery shell
│   │   └── explore-tools/page.tsx      # Planned tools & confirmation badges
│   ├── components/
│   │   ├── brand/ZeusLogo.tsx          # Electric-blue lightning mark & wordmark
│   │   ├── chat/
│   │   │   ├── ChatWorkspace.tsx       # Conversation state, welcome/thread switch, preview responder
│   │   │   ├── ChatWelcome.tsx         # Empty-state welcome screen & suggested prompt cards
│   │   │   ├── ChatMessageItem.tsx     # Markdown/GFM rendering, CodeBlock, citations, actions
│   │   │   ├── ChatComposer.tsx        # Multiline composer, attachments, voice/search toggles
│   │   │   └── ModelSelector.tsx       # Provider-grouped model dropdown with capability tags
│   │   ├── layout/
│   │   │   ├── AppShell.tsx            # Responsive shell, header, mobile drawer state
│   │   │   └── Sidebar.tsx             # Collapsible sidebar, search, history, nav, profile footer
│   │   ├── providers/ThemeProvider.tsx # Dark-first theme context with localStorage persistence
│   │   └── ui/
│   │       ├── CodeBlock.tsx           # Code block with copy button
│   │       └── ThemeToggle.tsx         # Accessible theme switch button
│   ├── data/mockConversations.ts       # Realistic development placeholder data
│   ├── lib/
│   │   ├── api/client.ts               # Typed FastAPI client contract & integration flags
│   │   ├── auth/supabasePlaceholder.ts # Supabase Auth config detector & session placeholder
│   │   ├── fileValidation.ts           # Extension allowlist, size limits, local image preview
│   │   └── models.ts                   # Placeholder Gemini / Groq / Local model slots
│   └── types/zeus.ts                   # Strict TypeScript domain interfaces
├── next.config.ts
├── tsconfig.json
└── package.json
```

---

## 2. Design System

- **Palette:** Obsidian/charcoal (`#07090D`, `#0D1017`, `#131822`) and crisp light surfaces (`#F8FAFC`, `#FFFFFF`, `#F1F5F9`) paired with **Electric Blue** (`#2563EB` / `#3B82F6`) accents via CSS custom properties in `src/app/globals.css`.
- **Theme Persistence:** Defaults to `dark` mode; user selection persists in `localStorage` (`zeus-ai-theme`) and updates `document.documentElement.dataset.theme`.
- **Typography:** System sans-serif UI stack (`system-ui`, `Segoe UI`, `Roboto`) and monospace stack (`ui-monospace`, `Consolas`, `SFMono-Regular`) for offline-resilient, zero-latency font rendering.
- **Accessibility:** Keyboard navigation (`Enter` to send, `Shift+Enter` for newline), `aria-label`/`aria-expanded`/`aria-pressed` attributes, and visible `:focus-visible` electric-blue rings.

---

## 3. Backend Integration Points (Prepared for Stages 3–10)

- **Auth (`Stage 3`):** `src/lib/auth/supabasePlaceholder.ts` + `/login`, `/register`, `/forgot-password` forms ready for `@supabase/supabase-js` using `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY`.
- **Chat Streaming (`Stage 4`):** `src/lib/api/client.ts` defines `ChatStreamRequest` and `API_BASE_URL` (`NEXT_PUBLIC_API_URL`) for SSE `ReadableStream` consumption.
- **Files & RAG (`Stages 6–7`):** `src/lib/fileValidation.ts` validates PDF, DOCX, TXT, CSV, XLSX, PNG/JPG/WebP, MP4/MOV/WebM locally before multipart/signed-URL upload.

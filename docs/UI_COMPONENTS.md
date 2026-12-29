# ZEUS AI — UI Components Reference (Stage 2)

| Component | Path | Purpose & Key Props / Features |
|---|---|---|
| `ZeusLogo` | `src/components/brand/ZeusLogo.tsx` | Lightning SVG mark + `ZEUS AI` wordmark; supports `collapsed` mode. |
| `ThemeProvider` | `src/components/providers/ThemeProvider.tsx` | Provides `theme`, `setTheme`, `toggleTheme`; persists to `localStorage`. |
| `ThemeToggle` | `src/components/ui/ThemeToggle.tsx` | Accessible light/dark switcher button (`compact` prop for header). |
| `CodeBlock` | `src/components/ui/CodeBlock.tsx` | Monospace code container with language header and working clipboard copy button. |
| `Sidebar` | `src/components/layout/Sidebar.tsx` | Collapsible desktop sidebar + mobile overlay drawer, New Chat, conversation search, recent chats, workspace nav links, profile footer. |
| `AppShell` | `src/components/layout/AppShell.tsx` | Coordinates sidebar, responsive top header, Stage 2 preview badge, and main viewport. |
| `ChatWelcome` | `src/components/chat/ChatWelcome.tsx` | Empty-state greeting with tagline and 4 clickable suggested prompt cards. |
| `ChatMessageItem` | `src/components/chat/ChatMessageItem.tsx` | Renders user/assistant messages, GFM Markdown, tables, `CodeBlock`, attachment chips, citations, copy/regenerate/feedback actions, and typing dots. |
| `ChatComposer` | `src/components/chat/ChatComposer.tsx` | Multiline input (`Enter` send / `Shift+Enter` newline), multi-file & image pickers with validation error states, Web Search toggle, ModelSelector, Voice notice, Send/Stop button. |
| `ModelSelector` | `src/components/chat/ModelSelector.tsx` | Popover dropdown listing Gemini, Groq, and Local/OpenAI-compatible placeholder slots with capability badges. |
| `ChatWorkspace` | `src/components/chat/ChatWorkspace.tsx` | Stateful Stage 2 chat orchestrator managing conversations, local preview replies, stop, feedback, and regenerate. |

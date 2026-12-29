import type {
  Conversation,
  KnowledgeSpace,
  MemoryItem,
  ToolDefinition,
} from "@/types/zeus";

export const MOCK_CONVERSATIONS: Conversation[] = [
  {
    id: "conv-rag-architecture",
    title: "RAG Pipeline with pgvector & RLS",
    updatedAt: "Today",
    preview: "How should we structure chunk ownership in PostgreSQL?",
    knowledgeSpaceId: "ks-zeus-docs",
    messages: [
      {
        id: "m-1",
        role: "user",
        content:
          "How should ZEUS AI isolate document chunks per user when using pgvector?",
        createdAt: "10:14 AM",
      },
      {
        id: "m-2",
        role: "assistant",
        modelName: "Gemini (Primary Placeholder)",
        isDevPlaceholder: true,
        createdAt: "10:14 AM",
        content: `*(Development placeholder message — live AI streaming connects in Stage 4)*

To enforce strict user isolation in PostgreSQL + \`pgvector\`, combine **application-level filtering** with **Row-Level Security (RLS)**:

1. Store \`user_id UUID NOT NULL\` directly on \`document_chunks\`.
2. Index \`(user_id, document_id)\` alongside your \`HNSW\` vector index.
3. Enable \`FORCE ROW LEVEL SECURITY\` so queries only return rows where \`auth.uid() = user_id\`.

\`\`\`sql
CREATE POLICY "Users read own chunks"
  ON document_chunks FOR SELECT
  USING (auth.uid() = user_id);
\`\`\`

| Layer | Responsibility | Stage |
|---|---|---|
| FastAPI | Verify JWT & inject \`user_id\` | Stage 3 |
| pgvector | Cosine similarity + \`WHERE user_id = ...\` | Stage 6 |
| RLS | Database-level second lock | Stage 3+ |`,
        citations: [
          {
            id: "cit-1",
            fileName: "DATABASE_DESIGN.md",
            page: 3,
            snippet: "FORCE ROW LEVEL SECURITY on document_chunks",
          },
        ],
      },
    ],
  },
  {
    id: "conv-csv-analysis",
    title: "Q4 Product Metrics CSV Review",
    updatedAt: "Yesterday",
    preview: "Compare retention across cohorts from the uploaded CSV.",
    messages: [
      {
        id: "m-3",
        role: "user",
        content: "Summarize what Stage 7 will support for CSV and PDF uploads.",
        createdAt: "Yesterday",
      },
      {
        id: "m-4",
        role: "assistant",
        modelName: "Groq Open-Weight (Placeholder)",
        isDevPlaceholder: true,
        createdAt: "Yesterday",
        content: `*(Development placeholder message)*

In **Stage 6–7**, ZEUS AI will support:
- **Documents:** PDF, DOCX, TXT, CSV, and XLSX parsing with metadata preservation.
- **Images:** PNG, JPG, and WebP visual analysis plus OCR for scanned text.
- **Videos:** Asynchronous MP4/MOV audio transcription and keyframe sampling via background workers.`,
      },
    ],
  },
];

export const MOCK_KNOWLEDGE_SPACES: KnowledgeSpace[] = [
  {
    id: "ks-zeus-docs",
    name: "ZEUS Architecture Specs",
    description: "System, database, API, and security documentation for Stage 1–6.",
    documentCount: 7,
    updatedAt: "Placeholder",
  },
  {
    id: "ks-research",
    name: "AI Research Notes",
    description: "Papers, benchmarks, and prompt engineering references.",
    documentCount: 0,
    updatedAt: "Empty",
  },
];

export const MOCK_MEMORIES: MemoryItem[] = [
  {
    id: "mem-1",
    content: "Prefer concise, technical TypeScript and Python examples.",
    category: "preference",
    isActive: true,
    updatedAt: "Placeholder",
  },
  {
    id: "mem-2",
    content: "Use free-tier-first architecture with Gemini primary and Groq secondary.",
    category: "instruction",
    isActive: true,
    updatedAt: "Placeholder",
  },
];

export const EXPLORE_TOOLS: ToolDefinition[] = [
  {
    id: "tool-web-search",
    name: "Web Search",
    description: "Query live web results with source links via a configured search provider.",
    category: "search",
    requiresConfirmation: false,
    stageAvailable: "Stage 10",
  },
  {
    id: "tool-calculator",
    name: "Structured Calculator",
    description: "Deterministic math and unit conversions with exact precision.",
    category: "compute",
    requiresConfirmation: false,
    stageAvailable: "Stage 10",
  },
  {
    id: "tool-code-sandbox",
    name: "Sandboxed Code Execution",
    description: "Run Python data analysis in an isolated ephemeral container (no host access).",
    category: "code",
    requiresConfirmation: true,
    stageAvailable: "Stage 10",
  },
  {
    id: "tool-doc-reader",
    name: "Knowledge Base Retrieval (RAG)",
    description: "Semantic + keyword search across your private uploaded documents.",
    category: "files",
    requiresConfirmation: false,
    stageAvailable: "Stage 6",
  },
];

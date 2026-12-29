import type { AIModelOption } from "@/types/zeus";

/**
 * Development placeholder model catalog.
 * Live model availability will be fetched from FastAPI (/api/v1/models) in Stage 4.
 */
export const DEV_MODEL_OPTIONS: AIModelOption[] = [
  {
    id: "gemini-placeholder-primary",
    name: "Gemini Pro",
    provider: "gemini",
    providerLabel: "Google Gemini",
    integrationStatus: "dev-placeholder",
    description: "Multimodal reasoning for text, vision, and documents.",
    capabilities: { streaming: true, vision: true, tools: true, reasoning: true },
  },
  {
    id: "gemini-placeholder-fast",
    name: "Gemini Flash",
    provider: "gemini",
    providerLabel: "Google Gemini",
    integrationStatus: "dev-placeholder",
    description: "Fast everyday multimodal assistant.",
    capabilities: { streaming: true, vision: true, tools: true, reasoning: false },
  },
  {
    id: "groq-placeholder-fast",
    name: "Groq Llama",
    provider: "groq",
    providerLabel: "Groq",
    integrationStatus: "dev-placeholder",
    description: "High-speed open-weight inference.",
    capabilities: { streaming: true, vision: false, tools: true, reasoning: false },
  },
  {
    id: "local-placeholder-ollama",
    name: "Local Model",
    provider: "local",
    providerLabel: "OpenAI-Compatible",
    integrationStatus: "dev-placeholder",
    description: "Local or custom OpenAI-compatible endpoint.",
    capabilities: { streaming: true, vision: false, tools: false, reasoning: false },
  },
];

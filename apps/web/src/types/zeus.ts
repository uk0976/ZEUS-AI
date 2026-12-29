export type ThemeMode = "dark" | "light";

export type AIProviderId = "gemini" | "groq" | "local" | "future";

export interface ModelCapabilities {
  streaming: boolean;
  vision: boolean;
  tools: boolean;
  reasoning: boolean;
}

export interface AIModelOption {
  id: string;
  name: string;
  provider: AIProviderId;
  providerLabel: string;
  integrationStatus: "dev-placeholder";
  description: string;
  capabilities: ModelCapabilities;
}

export type AttachmentCategory = "document" | "image" | "video";

export interface PendingAttachment {
  id: string;
  file?: File;
  name: string;
  size: number;
  mimeType: string;
  category: AttachmentCategory;
  previewUrl?: string;
  status: "staged-local" | "validation-error";
  errorMessage?: string;
}

export interface MessageAttachmentSummary {
  id: string;
  name: string;
  size: number;
  category: AttachmentCategory;
  previewUrl?: string;
}

export interface Citation {
  id: string;
  fileName: string;
  page?: number;
  snippet?: string;
}

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  createdAt: string;
  modelName?: string;
  attachments?: MessageAttachmentSummary[];
  citations?: Citation[];
  isStreaming?: boolean;
  feedback?: "up" | "down" | null;
  isDevPlaceholder?: boolean;
}

export interface Conversation {
  id: string;
  title: string;
  updatedAt: string;
  preview: string;
  knowledgeSpaceId?: string;
  messages: ChatMessage[];
}

export interface KnowledgeSpace {
  id: string;
  name: string;
  description: string;
  documentCount: number;
  updatedAt: string;
}

export interface MemoryItem {
  id: string;
  content: string;
  category: "preference" | "fact" | "instruction";
  isActive: boolean;
  updatedAt: string;
}

export interface ToolDefinition {
  id: string;
  name: string;
  description: string;
  category: "search" | "compute" | "code" | "files";
  requiresConfirmation: boolean;
  stageAvailable: string;
}

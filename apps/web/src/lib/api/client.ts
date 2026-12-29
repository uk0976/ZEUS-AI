/**
 * Stage 2 Frontend API Client Placeholder.
 * Prepared for Stage 3+ FastAPI integration at NEXT_PUBLIC_API_URL.
 * Does not fabricate backend responses or store secrets.
 */

export const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000/api/v1";

export interface ApiErrorPayload {
  error: {
    code: string;
    message: string;
    request_id?: string;
    details?: Record<string, unknown>;
  };
}

export interface ChatStreamRequest {
  conversationId: string;
  content: string;
  modelId: string;
  webSearchEnabled: boolean;
  attachmentIds: string[];
}

export interface BackendIntegrationStatus {
  authConnected: boolean;
  chatConnected: boolean;
  ragConnected: boolean;
  voiceConnected: boolean;
  imageGenConnected: boolean;
}

export const STAGE_2_INTEGRATION_STATUS: BackendIntegrationStatus = {
  authConnected: false,
  chatConnected: false,
  ragConnected: false,
  voiceConnected: false,
  imageGenConnected: false,
};

export async function checkBackendHealth(): Promise<{ reachable: boolean }> {
  // Placeholder until Stage 3 FastAPI /api/v1/health is deployed
  return { reachable: false };
}

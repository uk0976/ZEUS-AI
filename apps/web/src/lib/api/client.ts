export const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000/api/v1";

export interface ApiErrorPayload {
  error?: {
    code?: string;
    message?: string;
    request_id?: string;
    details?: Record<string, unknown>;
  };
}

export class ApiClientError extends Error {
  status: number;
  code: string;

  constructor(status: number, code: string, message: string) {
    super(message);
    this.name = "ApiClientError";
    this.status = status;
    this.code = code;
  }
}

export interface ApiProfile {
  id: string;
  email: string | null;
  display_name: string | null;
  avatar_url: string | null;
  role: string;
  created_at: string;
  updated_at: string;
}

export interface ApiConversation {
  id: string;
  user_id: string;
  knowledge_space_id: string | null;
  title: string;
  created_at: string;
  updated_at: string;
}

export interface ApiMessage {
  id: string;
  conversation_id: string;
  user_id: string;
  role: "user" | "assistant" | "system";
  content: string;
  model: string | null;
  provider: string | null;
  created_at: string;
}

export interface ApiKnowledgeSpace {
  id: string;
  user_id: string;
  name: string;
  description: string | null;
  created_at: string;
  updated_at: string;
}

export interface ApiUploadedFile {
  id: string;
  user_id: string;
  knowledge_space_id: string | null;
  filename: string;
  storage_path: string;
  mime_type: string;
  file_size: number;
  processing_status: string;
  created_at: string;
}

async function apiRequest<T>(
  path: string,
  accessToken: string,
  init: RequestInit = {}
): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      ...init,
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${accessToken}`,
        ...(init.headers ?? {}),
      },
    });
  } catch {
    throw new ApiClientError(
      0,
      "BACKEND_UNREACHABLE",
      "Unable to reach the ZEUS backend API. Check that FastAPI is running."
    );
  }

  if (!response.ok) {
    let code = "HTTP_ERROR";
    let message = `Request failed with status ${response.status}.`;
    try {
      const data = (await response.json()) as ApiErrorPayload;
      if (data.error?.code) code = data.error.code;
      if (data.error?.message) message = data.error.message;
    } catch {
      // Non-JSON error body
    }
    throw new ApiClientError(response.status, code, message);
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return (await response.json()) as T;
}

export const zeusApi = {
  getMyProfile: (token: string) => apiRequest<ApiProfile>("/users/me", token),
  updateMyProfile: (
    token: string,
    payload: { display_name?: string; avatar_url?: string }
  ) =>
    apiRequest<ApiProfile>("/users/me", token, {
      method: "PATCH",
      body: JSON.stringify(payload),
    }),

  listConversations: (token: string) =>
    apiRequest<ApiConversation[]>("/conversations", token),
  createConversation: (
    token: string,
    title: string,
    knowledgeSpaceId?: string
  ) =>
    apiRequest<ApiConversation>("/conversations", token, {
      method: "POST",
      body: JSON.stringify({
        title,
        knowledge_space_id: knowledgeSpaceId ?? null,
      }),
    }),
  deleteConversation: (token: string, conversationId: string) =>
    apiRequest<void>(`/conversations/${conversationId}`, token, {
      method: "DELETE",
    }),

  listMessages: (token: string, conversationId: string) =>
    apiRequest<ApiMessage[]>(`/conversations/${conversationId}/messages`, token),
  createMessage: (
    token: string,
    conversationId: string,
    payload: { role: "user" | "assistant" | "system"; content: string; model?: string; provider?: string }
  ) =>
    apiRequest<ApiMessage>(`/conversations/${conversationId}/messages`, token, {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  listKnowledgeSpaces: (token: string) =>
    apiRequest<ApiKnowledgeSpace[]>("/knowledge-spaces", token),
  createKnowledgeSpace: (
    token: string,
    payload: { name: string; description?: string }
  ) =>
    apiRequest<ApiKnowledgeSpace>("/knowledge-spaces", token, {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  deleteKnowledgeSpace: (token: string, spaceId: string) =>
    apiRequest<void>(`/knowledge-spaces/${spaceId}`, token, {
      method: "DELETE",
    }),

  listFiles: (token: string) => apiRequest<ApiUploadedFile[]>("/files", token),
  deleteFile: (token: string, fileId: string) =>
    apiRequest<void>(`/files/${fileId}`, token, { method: "DELETE" }),
};

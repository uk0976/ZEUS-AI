"use client";

import React, { useEffect, useRef, useState } from "react";
import { AlertCircle } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { ChatComposer } from "@/components/chat/ChatComposer";
import { ChatMessageItem } from "@/components/chat/ChatMessageItem";
import { ChatWelcome } from "@/components/chat/ChatWelcome";
import { useAuth } from "@/components/providers/AuthProvider";
import { zeusApi } from "@/lib/api/client";
import { DEV_MODEL_OPTIONS } from "@/lib/models";
import type { ChatMessage, Conversation, PendingAttachment } from "@/types/zeus";

export function ChatWorkspace() {
  const { accessToken } = useAuth();
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [input, setInput] = useState("");
  const [selectedModelId, setSelectedModelId] = useState(
    DEV_MODEL_OPTIONS[0].id
  );
  const [attachments, setAttachments] = useState<PendingAttachment[]>([]);
  const [webSearchEnabled, setWebSearchEnabled] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);

  const activeConversation =
    conversations.find((c) => c.id === activeId) ?? null;

  useEffect(() => {
    if (!accessToken) {
      setConversations([]);
      setActiveId(null);
      return;
    }

    let active = true;
    zeusApi
      .listConversations(accessToken)
      .then((rows) => {
        if (!active) return;
        setConversations(
          rows.map((r) => ({
            id: r.id,
            title: r.title,
            updatedAt: new Date(r.updated_at).toLocaleDateString(),
            preview: "",
            knowledgeSpaceId: r.knowledge_space_id ?? undefined,
            messages: [],
          }))
        );
        setErrorMsg(null);
      })
      .catch((err: unknown) => {
        if (!active) return;
        setErrorMsg(
          err instanceof Error
            ? err.message
            : "Failed to load conversations from backend."
        );
      });

    return () => {
      active = false;
    };
  }, [accessToken]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [activeConversation?.messages.length]);

  const handleSelectConversation = async (id: string) => {
    setActiveId(id);
    setErrorMsg(null);
    if (!accessToken) return;
    try {
      const msgs = await zeusApi.listMessages(accessToken, id);
      const mapped: ChatMessage[] = msgs.map((m) => ({
        id: m.id,
        role: m.role === "assistant" ? "assistant" : "user",
        content: m.content,
        createdAt: new Date(m.created_at).toLocaleTimeString([], {
          hour: "2-digit",
          minute: "2-digit",
        }),
        modelName: m.model ?? undefined,
      }));
      setConversations((prev) =>
        prev.map((c) => (c.id === id ? { ...c, messages: mapped } : c))
      );
    } catch (err: unknown) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : "Failed to load messages for this conversation."
      );
    }
  };

  const handleDeleteConversation = async (id: string) => {
    setErrorMsg(null);
    if (accessToken) {
      try {
        await zeusApi.deleteConversation(accessToken, id);
      } catch (err: unknown) {
        setErrorMsg(
          err instanceof Error
            ? err.message
            : "Failed to delete conversation."
        );
        return;
      }
    }
    setConversations((prev) => prev.filter((c) => c.id !== id));
    if (activeId === id) {
      setActiveId(null);
    }
  };

  const handleNewChat = () => {
    setActiveId(null);
    setInput("");
    setAttachments([]);
    setErrorMsg(null);
  };

  const handleSend = async () => {
    const validAttachments = attachments.filter(
      (a) => a.status === "staged-local"
    );
    const trimmed = input.trim();
    if (!trimmed && validAttachments.length === 0) return;

    if (!accessToken) {
      setErrorMsg("Please sign in to create and persist conversations.");
      return;
    }

    setErrorMsg(null);
    setIsSending(true);
    const messageText = trimmed || "(Attached files)";

    try {
      let targetConvId = activeId;
      if (!targetConvId) {
        const created = await zeusApi.createConversation(
          accessToken,
          messageText.slice(0, 60)
        );
        targetConvId = created.id;
        const newConv: Conversation = {
          id: created.id,
          title: created.title,
          updatedAt: "Just now",
          preview: messageText,
          messages: [],
        };
        setConversations((prev) => [newConv, ...prev]);
        setActiveId(created.id);
      }

      const persisted = await zeusApi.createMessage(accessToken, targetConvId, {
        role: "user",
        content: messageText,
      });

      const uiMessage: ChatMessage = {
        id: persisted.id,
        role: "user",
        content: persisted.content,
        createdAt: new Date(persisted.created_at).toLocaleTimeString([], {
          hour: "2-digit",
          minute: "2-digit",
        }),
        attachments: validAttachments.map((a) => ({
          id: a.id,
          name: a.name,
          size: a.size,
          category: a.category,
          previewUrl: a.previewUrl,
        })),
      };

      setConversations((prev) =>
        prev.map((c) =>
          c.id === targetConvId
            ? { ...c, messages: [...c.messages, uiMessage] }
            : c
        )
      );
      setInput("");
      setAttachments([]);
    } catch (err: unknown) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : "Failed to save message to backend."
      );
    } finally {
      setIsSending(false);
    }
  };

  return (
    <AppShell
      title={activeConversation?.title ?? "New Chat"}
      conversations={conversations}
      activeConversationId={activeId}
      onSelectConversation={handleSelectConversation}
      onDeleteConversation={handleDeleteConversation}
      onNewChat={handleNewChat}
    >
      <div className="flex min-h-0 flex-1 flex-col">
        {errorMsg && (
          <div className="mx-auto mt-3 flex w-full max-w-3xl items-center gap-2 rounded-xl border border-[var(--danger)]/40 bg-[var(--danger-subtle)] px-4 py-2.5 text-xs text-[var(--danger)]">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        {!activeConversation ? (
          <div className="flex flex-1 overflow-y-auto">
            <ChatWelcome />
          </div>
        ) : (
          <div className="flex-1 overflow-y-auto">
            <div className="divide-y divide-[var(--border-subtle)]/40">
              {activeConversation.messages.map((msg) => (
                <ChatMessageItem key={msg.id} message={msg} />
              ))}
            </div>
            <div ref={bottomRef} />
          </div>
        )}

        <ChatComposer
          input={input}
          onInputChange={setInput}
          onSend={handleSend}
          isGenerating={isSending}
          models={DEV_MODEL_OPTIONS}
          selectedModelId={selectedModelId}
          onSelectModel={setSelectedModelId}
          attachments={attachments}
          onAddAttachments={(items) =>
            setAttachments((prev) => [...prev, ...items])
          }
          onRemoveAttachment={(id) =>
            setAttachments((prev) => prev.filter((a) => a.id !== id))
          }
          webSearchEnabled={webSearchEnabled}
          onToggleWebSearch={() => setWebSearchEnabled((prev) => !prev)}
        />
      </div>
    </AppShell>
  );
}

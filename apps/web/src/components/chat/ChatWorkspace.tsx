"use client";

import React, { useEffect, useRef, useState } from "react";
import { AppShell } from "@/components/layout/AppShell";
import { ChatComposer } from "@/components/chat/ChatComposer";
import { ChatMessageItem } from "@/components/chat/ChatMessageItem";
import { ChatWelcome } from "@/components/chat/ChatWelcome";
import { DEV_MODEL_OPTIONS } from "@/lib/models";
import type { ChatMessage, Conversation, PendingAttachment } from "@/types/zeus";

export function ChatWorkspace() {
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [input, setInput] = useState("");
  const [selectedModelId, setSelectedModelId] = useState(
    DEV_MODEL_OPTIONS[0].id
  );
  const [attachments, setAttachments] = useState<PendingAttachment[]>([]);
  const [webSearchEnabled, setWebSearchEnabled] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);

  const activeConversation =
    conversations.find((c) => c.id === activeId) ?? null;

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [activeConversation?.messages.length, isGenerating]);

  const handleNewChat = () => {
    if (timerRef.current) clearTimeout(timerRef.current);
    setIsGenerating(false);
    setActiveId(null);
    setInput("");
    setAttachments([]);
  };

  const handleSend = () => {
    const validAttachments = attachments.filter(
      (a) => a.status === "staged-local"
    );
    if (!input.trim() && validAttachments.length === 0) return;

    const selectedModel =
      DEV_MODEL_OPTIONS.find((m) => m.id === selectedModelId) ??
      DEV_MODEL_OPTIONS[0];

    const userMessage: ChatMessage = {
      id: `msg-${crypto.randomUUID().slice(0, 8)}`,
      role: "user",
      content: input.trim() || "(Attached files)",
      createdAt: "Just now",
      attachments: validAttachments.map((a) => ({
        id: a.id,
        name: a.name,
        size: a.size,
        category: a.category,
        previewUrl: a.previewUrl,
      })),
    };

    const placeholderId = `msg-${crypto.randomUUID().slice(0, 8)}`;
    const streamingMessage: ChatMessage = {
      id: placeholderId,
      role: "assistant",
      content: "",
      createdAt: "Just now",
      modelName: selectedModel.name,
      isStreaming: true,
      isDevPlaceholder: true,
    };

    let targetConvId = activeId;
    if (!targetConvId) {
      targetConvId = `conv-${crypto.randomUUID().slice(0, 8)}`;
      const newConv: Conversation = {
        id: targetConvId,
        title: userMessage.content.slice(0, 42) || "New Chat",
        updatedAt: "Just now",
        preview: userMessage.content,
        messages: [userMessage, streamingMessage],
      };
      setConversations((prev) => [newConv, ...prev]);
      setActiveId(targetConvId);
    } else {
      setConversations((prev) =>
        prev.map((c) =>
          c.id === targetConvId
            ? {
                ...c,
                messages: [...c.messages, userMessage, streamingMessage],
              }
            : c
        )
      );
    }

    setInput("");
    setAttachments([]);
    setIsGenerating(true);

    const convIdForClosure = targetConvId;
    timerRef.current = setTimeout(() => {
      setConversations((prev) =>
        prev.map((c) =>
          c.id === convIdForClosure
            ? {
                ...c,
                messages: c.messages.map((m) =>
                  m.id === placeholderId
                    ? {
                        ...m,
                        isStreaming: false,
                        content: `AI backend is not connected yet.\n\n- **Model:** \`${selectedModel.name}\`\n- **Web Search:** ${webSearchEnabled ? "On" : "Off"}\n- **Attachments:** ${validAttachments.length}`,
                      }
                    : m
                ),
              }
            : c
        )
      );
      setIsGenerating(false);
    }, 650);
  };

  const handleStop = () => {
    if (timerRef.current) clearTimeout(timerRef.current);
    setIsGenerating(false);
    if (!activeId) return;
    setConversations((prev) =>
      prev.map((c) =>
        c.id === activeId
          ? {
              ...c,
              messages: c.messages.map((m) =>
                m.isStreaming
                  ? {
                      ...m,
                      isStreaming: false,
                      content:
                        m.content ||
                        "*Generation stopped in Stage 2 UI Preview.*",
                    }
                  : m
              ),
            }
          : c
      )
    );
  };

  const handleFeedback = (messageId: string, feedback: "up" | "down") => {
    if (!activeId) return;
    setConversations((prev) =>
      prev.map((c) =>
        c.id === activeId
          ? {
              ...c,
              messages: c.messages.map((m) =>
                m.id === messageId
                  ? { ...m, feedback: m.feedback === feedback ? null : feedback }
                  : m
              ),
            }
          : c
      )
    );
  };

  const handleRegenerate = (messageId: string) => {
    if (!activeId) return;
    setConversations((prev) =>
      prev.map((c) =>
        c.id === activeId
          ? {
              ...c,
              messages: c.messages.map((m) =>
                m.id === messageId
                  ? {
                      ...m,
                      content:
                        "*Regenerate clicked in Stage 2 UI Preview. Live regeneration connects in Stage 4.*",
                    }
                  : m
              ),
            }
          : c
      )
    );
  };

  return (
    <AppShell
      title={activeConversation?.title ?? "New Chat"}
      conversations={conversations}
      activeConversationId={activeId}
      onSelectConversation={(id) => setActiveId(id)}
      onNewChat={handleNewChat}
    >
      <div className="flex min-h-0 flex-1 flex-col">
        {!activeConversation ? (
          <div className="flex flex-1 overflow-y-auto">
            <ChatWelcome />
          </div>
        ) : (
          <div className="flex-1 overflow-y-auto">
            <div className="divide-y divide-[var(--border-subtle)]/40">
              {activeConversation.messages.map((msg) => (
                <ChatMessageItem
                  key={msg.id}
                  message={msg}
                  onFeedback={handleFeedback}
                  onRegenerate={handleRegenerate}
                />
              ))}
            </div>
            <div ref={bottomRef} />
          </div>
        )}

        <ChatComposer
          input={input}
          onInputChange={setInput}
          onSend={handleSend}
          onStop={handleStop}
          isGenerating={isGenerating}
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

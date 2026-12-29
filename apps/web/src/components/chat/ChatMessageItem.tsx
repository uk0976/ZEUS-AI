"use client";

import React, { useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import {
  Check,
  Copy,
  FileText,
  Film,
  Image as ImageIcon,
  RotateCcw,
  ThumbsDown,
  ThumbsUp,
  User,
} from "lucide-react";
import { ZeusLogo } from "@/components/brand/ZeusLogo";
import { CodeBlock } from "@/components/ui/CodeBlock";
import { formatBytes } from "@/lib/fileValidation";
import type { ChatMessage } from "@/types/zeus";

interface ChatMessageItemProps {
  message: ChatMessage;
  onRegenerate?: (messageId: string) => void;
  onFeedback?: (messageId: string, feedback: "up" | "down") => void;
}

export function ChatMessageItem({
  message,
  onRegenerate,
  onFeedback,
}: ChatMessageItemProps) {
  const [copied, setCopied] = useState(false);
  const isUser = message.role === "user";

  const handleCopyMessage = async () => {
    try {
      await navigator.clipboard.writeText(message.content);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore clipboard failures
    }
  };

  return (
    <article
      className={`w-full py-5 ${
        isUser ? "bg-transparent" : "bg-[var(--bg-secondary)]/60"
      }`}
    >
      <div className="mx-auto flex w-full max-w-3xl gap-3.5 px-4">
        {/* Avatar */}
        <div className="shrink-0 pt-0.5">
          {isUser ? (
            <div className="flex h-7 w-7 items-center justify-center rounded-lg border border-[var(--border-strong)] bg-[var(--bg-elevated)] text-[var(--text-secondary)]">
              <User className="h-4 w-4" />
            </div>
          ) : (
            <ZeusLogo size={28} showWordmark={false} />
          )}
        </div>

        {/* Body */}
        <div className="min-w-0 flex-1 space-y-2.5">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="font-semibold text-[var(--text-primary)]">
              {isUser ? "You" : "ZEUS AI"}
            </span>
            {!isUser && message.modelName && (
              <span className="rounded-md bg-[var(--bg-elevated)] px-1.5 py-0.5 text-[10px] text-[var(--text-muted)] border border-[var(--border-subtle)]">
                {message.modelName}
              </span>
            )}
            <span className="text-[11px] text-[var(--text-muted)]">
              {message.createdAt}
            </span>
          </div>

          {/* Attachments on message */}
          {message.attachments && message.attachments.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {message.attachments.map((att) => (
                <div
                  key={att.id}
                  className="flex items-center gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-1.5 text-xs"
                >
                  {att.category === "image" && att.previewUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={att.previewUrl}
                      alt={att.name}
                      className="h-8 w-8 rounded object-cover"
                    />
                  ) : att.category === "image" ? (
                    <ImageIcon className="h-4 w-4 text-[var(--accent)]" />
                  ) : att.category === "video" ? (
                    <Film className="h-4 w-4 text-[var(--accent)]" />
                  ) : (
                    <FileText className="h-4 w-4 text-[var(--accent)]" />
                  )}
                  <div className="min-w-0">
                    <p className="max-w-[180px] truncate font-medium text-[var(--text-primary)]">
                      {att.name}
                    </p>
                    <p className="text-[10px] text-[var(--text-muted)]">
                      {formatBytes(att.size)}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Message Content */}
          {message.isStreaming && !message.content ? (
            <div className="flex items-center gap-1.5 py-2" aria-label="Generating response">
              <span className="h-2 w-2 rounded-full bg-[var(--accent)] animate-pulse-dot" />
              <span
                className="h-2 w-2 rounded-full bg-[var(--accent)] animate-pulse-dot"
                style={{ animationDelay: "0.2s" }}
              />
              <span
                className="h-2 w-2 rounded-full bg-[var(--accent)] animate-pulse-dot"
                style={{ animationDelay: "0.4s" }}
              />
            </div>
          ) : isUser ? (
            <p className="whitespace-pre-wrap text-sm leading-relaxed text-[var(--text-primary)]">
              {message.content}
            </p>
          ) : (
            <div className="prose-zeus text-sm leading-relaxed text-[var(--text-primary)] space-y-3">
              <ReactMarkdown
                remarkPlugins={[remarkGfm]}
                components={{
                  code({ className, children, ...props }) {
                    const match = /language-(\w+)/.exec(className || "");
                    const codeText = String(children).replace(/\n$/, "");
                    const isBlock = Boolean(match) || codeText.includes("\n");
                    if (isBlock) {
                      return (
                        <CodeBlock
                          language={match?.[1]}
                          code={codeText}
                        />
                      );
                    }
                    return (
                      <code
                        className="rounded bg-[var(--bg-elevated)] px-1.5 py-0.5 font-mono text-xs text-[var(--accent-hover)] border border-[var(--border-subtle)]"
                        {...props}
                      >
                        {children}
                      </code>
                    );
                  },
                  table({ children }) {
                    return (
                      <div className="my-3 overflow-x-auto rounded-lg border border-[var(--border-subtle)]">
                        <table className="w-full border-collapse text-left text-xs">
                          {children}
                        </table>
                      </div>
                    );
                  },
                  th({ children }) {
                    return (
                      <th className="border-b border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 font-semibold text-[var(--text-primary)]">
                        {children}
                      </th>
                    );
                  },
                  td({ children }) {
                    return (
                      <td className="border-b border-[var(--border-subtle)] px-3 py-2 text-[var(--text-secondary)]">
                        {children}
                      </td>
                    );
                  },
                  ul({ children }) {
                    return <ul className="list-disc pl-5 space-y-1">{children}</ul>;
                  },
                  ol({ children }) {
                    return <ol className="list-decimal pl-5 space-y-1">{children}</ol>;
                  },
                }}
              >
                {message.content}
              </ReactMarkdown>
            </div>
          )}

          {/* Citations */}
          {!isUser && message.citations && message.citations.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5 pt-1">
              <span className="text-[11px] font-medium text-[var(--text-muted)]">
                Sources:
              </span>
              {message.citations.map((cit) => (
                <span
                  key={cit.id}
                  title={cit.snippet}
                  className="inline-flex items-center gap-1 rounded-md border border-[var(--accent-border)] bg-[var(--accent-subtle)] px-2 py-0.5 text-[11px] text-[var(--text-primary)]"
                >
                  <FileText className="h-3 w-3 text-[var(--accent)]" />
                  <span>{cit.fileName}</span>
                  {cit.page !== undefined && (
                    <span className="text-[var(--text-muted)]">p.{cit.page}</span>
                  )}
                </span>
              ))}
            </div>
          )}

          {/* Assistant Actions */}
          {!isUser && !message.isStreaming && (
            <div className="flex items-center gap-1 pt-1">
              <button
                type="button"
                onClick={handleCopyMessage}
                aria-label="Copy message"
                title="Copy message"
                className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs text-[var(--text-muted)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
              >
                {copied ? (
                  <Check className="h-3.5 w-3.5 text-[var(--success)]" />
                ) : (
                  <Copy className="h-3.5 w-3.5" />
                )}
              </button>

              {onRegenerate && (
                <button
                  type="button"
                  onClick={() => onRegenerate(message.id)}
                  aria-label="Regenerate response"
                  title="Regenerate response (preview)"
                  className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs text-[var(--text-muted)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                </button>
              )}

              {onFeedback && (
                <>
                  <button
                    type="button"
                    onClick={() => onFeedback(message.id, "up")}
                    aria-label="Thumbs up"
                    title="Helpful"
                    className={`rounded-md p-1 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] ${
                      message.feedback === "up"
                        ? "text-[var(--accent)] bg-[var(--accent-subtle)]"
                        : "text-[var(--text-muted)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
                    }`}
                  >
                    <ThumbsUp className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onFeedback(message.id, "down")}
                    aria-label="Thumbs down"
                    title="Not helpful"
                    className={`rounded-md p-1 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] ${
                      message.feedback === "down"
                        ? "text-[var(--danger)] bg-[var(--danger-subtle)]"
                        : "text-[var(--text-muted)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
                    }`}
                  >
                    <ThumbsDown className="h-3.5 w-3.5" />
                  </button>
                </>
              )}
            </div>
          )}
        </div>
      </div>
    </article>
  );
}

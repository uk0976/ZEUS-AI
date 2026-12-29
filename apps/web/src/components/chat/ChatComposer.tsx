"use client";

import React, { useRef, useState } from "react";
import {
  AlertCircle,
  ArrowUp,
  FileText,
  Film,
  Globe,
  Image as ImageIcon,
  Mic,
  Paperclip,
  Square,
  X,
} from "lucide-react";
import { ModelSelector } from "@/components/chat/ModelSelector";
import {
  ACCEPTED_FILE_INPUT,
  formatBytes,
  validateAndStageFile,
} from "@/lib/fileValidation";
import type { AIModelOption, PendingAttachment } from "@/types/zeus";

interface ChatComposerProps {
  input: string;
  onInputChange: (val: string) => void;
  onSend: () => void;
  onStop?: () => void;
  isGenerating?: boolean;
  models: AIModelOption[];
  selectedModelId: string;
  onSelectModel: (id: string) => void;
  attachments: PendingAttachment[];
  onAddAttachments: (items: PendingAttachment[]) => void;
  onRemoveAttachment: (id: string) => void;
  webSearchEnabled: boolean;
  onToggleWebSearch: () => void;
}

export function ChatComposer({
  input,
  onInputChange,
  onSend,
  onStop,
  isGenerating = false,
  models,
  selectedModelId,
  onSelectModel,
  attachments,
  onAddAttachments,
  onRemoveAttachment,
  webSearchEnabled,
  onToggleWebSearch,
}: ChatComposerProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const imageInputRef = useRef<HTMLInputElement>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const handleFilesSelected = (files: FileList | null) => {
    if (!files || files.length === 0) return;
    const staged = Array.from(files).map(validateAndStageFile);
    onAddAttachments(staged);
    setNotice(null);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      if (!isGenerating && (input.trim() || attachments.some((a) => a.status === "staged-local"))) {
        onSend();
      }
    }
  };

  const hasValidContent =
    input.trim().length > 0 ||
    attachments.some((a) => a.status === "staged-local");

  return (
    <div className="border-t border-[var(--border-subtle)] bg-[var(--bg-primary)] px-4 py-3">
      <div className="mx-auto w-full max-w-3xl">
        {/* Notice Banner (e.g. Voice placeholder notice) */}
        {notice && (
          <div className="mb-2 flex items-center justify-between gap-2 rounded-lg border border-[var(--accent-border)] bg-[var(--accent-subtle)] px-3 py-2 text-xs text-[var(--text-primary)]">
            <span>{notice}</span>
            <button
              type="button"
              onClick={() => setNotice(null)}
              aria-label="Dismiss notice"
              className="text-[var(--text-muted)] hover:text-[var(--text-primary)]"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        )}

        {/* Composer Container */}
        <div className="rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-secondary)] p-2.5 shadow-sm focus-within:border-[var(--accent)] transition-colors">
          {/* Staged Attachments Preview */}
          {attachments.length > 0 && (
            <div className="mb-2.5 flex flex-wrap gap-2 px-1">
              {attachments.map((att) => {
                const isError = att.status === "validation-error";
                return (
                  <div
                    key={att.id}
                    className={`flex items-center gap-2 rounded-xl border px-2.5 py-1.5 text-xs ${
                      isError
                        ? "border-[var(--danger)]/50 bg-[var(--danger-subtle)] text-[var(--danger)]"
                        : "border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-primary)]"
                    }`}
                  >
                    {isError ? (
                      <AlertCircle className="h-4 w-4 shrink-0" />
                    ) : att.category === "image" && att.previewUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={att.previewUrl}
                        alt={att.name}
                        className="h-7 w-7 rounded object-cover shrink-0"
                      />
                    ) : att.category === "video" ? (
                      <Film className="h-4 w-4 shrink-0 text-[var(--accent)]" />
                    ) : (
                      <FileText className="h-4 w-4 shrink-0 text-[var(--accent)]" />
                    )}

                    <div className="min-w-0 max-w-[200px]">
                      <p className="truncate font-medium">{att.name}</p>
                      <p className="truncate text-[10px] opacity-80">
                        {isError
                          ? att.errorMessage
                          : formatBytes(att.size)}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => onRemoveAttachment(att.id)}
                      aria-label={`Remove ${att.name}`}
                      className="rounded p-0.5 hover:bg-black/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                );
              })}
            </div>
          )}

          {/* Textarea */}
          <textarea
            rows={2}
            value={input}
            onChange={(e) => onInputChange(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Message ZEUS AI..."
            aria-label="Message input"
            className="w-full resize-none bg-transparent px-2 py-1 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none max-h-48"
          />

          {/* Bottom Controls */}
          <div className="mt-2 flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-[var(--border-subtle)]/70">
            <div className="flex flex-wrap items-center gap-1.5">
              {/* Hidden file inputs */}
              <input
                ref={fileInputRef}
                type="file"
                multiple
                accept={ACCEPTED_FILE_INPUT}
                className="hidden"
                onChange={(e) => {
                  handleFilesSelected(e.target.files);
                  e.target.value = "";
                }}
              />
              <input
                ref={imageInputRef}
                type="file"
                multiple
                accept=".png,.jpg,.jpeg,.webp"
                className="hidden"
                onChange={(e) => {
                  handleFilesSelected(e.target.files);
                  e.target.value = "";
                }}
              />

              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                aria-label="Attach files"
                title="Attach documents, images, or videos (local validation)"
                className="inline-flex items-center gap-1.5 rounded-lg p-1.5 text-xs text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
              >
                <Paperclip className="h-4 w-4" />
              </button>

              <button
                type="button"
                onClick={() => imageInputRef.current?.click()}
                aria-label="Upload image"
                title="Attach images (PNG, JPG, WebP)"
                className="inline-flex items-center gap-1.5 rounded-lg p-1.5 text-xs text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
              >
                <ImageIcon className="h-4 w-4" />
              </button>

              <button
                type="button"
                onClick={onToggleWebSearch}
                aria-pressed={webSearchEnabled}
                aria-label="Toggle web search tool"
                title="Web Search tool toggle (connects in Stage 10)"
                className={`inline-flex items-center gap-1.5 rounded-lg border px-2 py-1 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] ${
                  webSearchEnabled
                    ? "border-[var(--accent-border)] bg-[var(--accent-subtle)] text-[var(--accent-hover)]"
                    : "border-transparent text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
                }`}
              >
                <Globe className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Search</span>
              </button>

              <ModelSelector
                models={models}
                selectedModelId={selectedModelId}
                onSelectModel={onSelectModel}
              />
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() =>
                  setNotice(
                    "Voice input and real-time talking mode require Stage 8 backend STT/WebRTC integration."
                  )
                }
                aria-label="Voice input (Stage 8)"
                title="Voice input (connects in Stage 8)"
                className="inline-flex items-center justify-center rounded-lg p-2 text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
              >
                <Mic className="h-4 w-4" />
              </button>

              {isGenerating ? (
                <button
                  type="button"
                  onClick={onStop}
                  aria-label="Stop generating"
                  title="Stop generation"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-[var(--text-primary)] text-[var(--bg-primary)] hover:opacity-90 transition-opacity focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
                >
                  <Square className="h-3.5 w-3.5 fill-current" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={onSend}
                  disabled={!hasValidContent}
                  aria-label="Send message"
                  title="Send message"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-[var(--accent)] text-white hover:bg-[var(--accent-hover)] disabled:opacity-40 disabled:cursor-not-allowed transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
                >
                  <ArrowUp className="h-4 w-4" />
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

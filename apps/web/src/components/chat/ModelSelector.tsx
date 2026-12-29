"use client";

import React, { useEffect, useRef, useState } from "react";
import { Check, ChevronDown, Cpu, Eye, Sparkles, Wrench } from "lucide-react";
import type { AIModelOption } from "@/types/zeus";

interface ModelSelectorProps {
  models: AIModelOption[];
  selectedModelId: string;
  onSelectModel: (modelId: string) => void;
}

export function ModelSelector({
  models,
  selectedModelId,
  onSelectModel,
}: ModelSelectorProps) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const selected =
    models.find((m) => m.id === selectedModelId) ?? models[0];

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, []);

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label="Select AI model"
        className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-1.5 text-xs font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
      >
        <Cpu className="h-3.5 w-3.5 text-[var(--accent)]" />
        <span className="max-w-[150px] truncate">{selected?.name}</span>
        <ChevronDown className="h-3.5 w-3.5 text-[var(--text-muted)]" />
      </button>

      {open && (
        <div
          role="listbox"
          aria-label="Available model placeholders"
          className="absolute bottom-full left-0 z-30 mb-2 w-80 max-w-[calc(100vw-2rem)] rounded-xl border border-[var(--border-strong)] bg-[var(--bg-secondary)] p-1.5 shadow-xl"
        >
          <div className="px-2.5 py-1.5 text-[10px] font-medium uppercase tracking-wider text-[var(--text-muted)]">
            Select Model
          </div>
          <div className="space-y-1">
            {models.map((model) => {
              const isSelected = model.id === selected?.id;
              return (
                <button
                  key={model.id}
                  type="button"
                  role="option"
                  aria-selected={isSelected}
                  onClick={() => {
                    onSelectModel(model.id);
                    setOpen(false);
                  }}
                  className={`flex w-full items-start justify-between gap-2 rounded-lg p-2.5 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] ${
                    isSelected
                      ? "bg-[var(--accent-subtle)] border border-[var(--accent-border)]"
                      : "hover:bg-[var(--bg-hover)]"
                  }`}
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-semibold text-[var(--text-primary)] truncate">
                        {model.name}
                      </span>
                    </div>
                    <p className="mt-0.5 text-[11px] text-[var(--text-muted)] line-clamp-2">
                      {model.providerLabel} · {model.description}
                    </p>
                    <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                      {model.capabilities.vision && (
                        <span className="inline-flex items-center gap-1 rounded bg-[var(--bg-elevated)] px-1.5 py-0.5 text-[10px] text-[var(--text-secondary)]">
                          <Eye className="h-2.5 w-2.5" /> Vision
                        </span>
                      )}
                      {model.capabilities.tools && (
                        <span className="inline-flex items-center gap-1 rounded bg-[var(--bg-elevated)] px-1.5 py-0.5 text-[10px] text-[var(--text-secondary)]">
                          <Wrench className="h-2.5 w-2.5" /> Tools
                        </span>
                      )}
                      {model.capabilities.reasoning && (
                        <span className="inline-flex items-center gap-1 rounded bg-[var(--bg-elevated)] px-1.5 py-0.5 text-[10px] text-[var(--text-secondary)]">
                          <Sparkles className="h-2.5 w-2.5" /> Reasoning
                        </span>
                      )}
                    </div>
                  </div>
                  {isSelected && (
                    <Check className="h-4 w-4 shrink-0 text-[var(--accent)] mt-0.5" />
                  )}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
